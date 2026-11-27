import { Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Dispatch } from '../models/Dispatch.js';
import { DispatchItem } from '../models/DispatchItem.js';
import { DeliveryConfirmation } from '../models/DeliveryConfirmation.js';
import { QualityInspection } from '../models/QualityInspection.js';
import { InventoryMovement } from '../models/InventoryMovement.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const createDispatch = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { clientId, locationId, vehicleReference, deliveryNotes } = req.body;

    const totalDispatches = await Dispatch.countDocuments({ workspaceId: req.user!.workspaceId });
    const year = new Date().getFullYear();
    const dispatchNumber = `DSP-${year}-${String(totalDispatches + 1).padStart(4, '0')}`;

    const dispatch = await Dispatch.create({
      workspaceId: req.user!.workspaceId,
      dispatchNumber,
      clientId,
      locationId,
      dispatchDate: new Date(),
      deliveryStaffId: req.user!.userId,
      vehicleReference,
      totalQuantity: 0,
      status: 'preparing',
      deliveryNotes,
    });

    sendSuccess(res, dispatch, 'Dispatch order created in preparing state.', 201);
  } catch (error) {
    next(error);
  }
};

export const addItemToDispatch = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params; // dispatchId
    const { categoryId, quantity, notes } = req.body;

    const dispatch = await Dispatch.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    });

    if (!dispatch) {
      sendError(res, 'Dispatch order not found.', 404);
      return;
    }

    if (dispatch.status !== 'preparing' && dispatch.status !== 'ready_for_dispatch') {
      sendError(res, `Cannot add items to dispatch in '${dispatch.status}' status.`, 400);
      return;
    }

    // Mathematical check: Item must be QC passed and not already dispatched
    const clientObjectId = dispatch.clientId;
    const catObjectId = new mongoose.Types.ObjectId(categoryId);

    const [qcAgg, prevDispatchAgg] = await Promise.all([
      QualityInspection.aggregate([
        {
          $match: {
            workspaceId: req.user!.workspaceId,
            clientId: clientObjectId,
            categoryId: catObjectId,
          },
        },
        { $group: { _id: null, totalPassed: { $sum: '$quantityPassed' } } },
      ]),
      DispatchItem.aggregate([
        {
          $match: {
            workspaceId: req.user!.workspaceId,
            clientId: clientObjectId,
            categoryId: catObjectId,
          },
        },
        { $group: { _id: null, totalDispatched: { $sum: '$quantity' } } },
      ]),
    ]);

    const totalPassed = qcAgg[0]?.totalPassed || 0;
    const totalAlreadyDispatched = prevDispatchAgg[0]?.totalDispatched || 0;
    const eligibleQuantity = Math.max(0, totalPassed - totalAlreadyDispatched);

    if (quantity > eligibleQuantity) {
      sendError(
        res,
        `Cannot dispatch ${quantity} items. Only ${eligibleQuantity} items are eligible for delivery (QC Passed: ${totalPassed}, Previously Dispatched: ${totalAlreadyDispatched}).`,
        400
      );
      return;
    }

    const item = await DispatchItem.create({
      workspaceId: req.user!.workspaceId,
      dispatchId: dispatch._id,
      clientId: dispatch.clientId,
      categoryId,
      quantity,
      notes,
    });

    dispatch.totalQuantity += quantity;
    dispatch.status = 'ready_for_dispatch';
    await dispatch.save();

    await InventoryMovement.create({
      workspaceId: req.user!.workspaceId,
      movementType: 'DISPATCH_ALLOCATE',
      clientId: dispatch.clientId,
      categoryId,
      quantity,
      sourceRefType: 'Dispatch',
      sourceRefId: dispatch.dispatchNumber,
      notes: `Allocated ${quantity} items to dispatch ${dispatch.dispatchNumber}`,
      performedBy: req.user!.userId,
    });

    sendSuccess(res, { item, dispatch }, 'Items added to dispatch order.', 201);
  } catch (error) {
    next(error);
  }
};

export const markDispatched = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const dispatch = await Dispatch.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    });

    if (!dispatch) {
      sendError(res, 'Dispatch not found.', 404);
      return;
    }

    dispatch.status = 'dispatched';
    dispatch.departedAt = new Date();
    await dispatch.save();

    await InventoryMovement.create({
      workspaceId: req.user!.workspaceId,
      movementType: 'DISPATCH_DEPART',
      clientId: dispatch.clientId,
      categoryId: dispatch._id as any,
      quantity: dispatch.totalQuantity,
      sourceRefType: 'Dispatch',
      sourceRefId: dispatch.dispatchNumber,
      notes: `Dispatch ${dispatch.dispatchNumber} departed facility in transit to client`,
      performedBy: req.user!.userId,
    });

    sendSuccess(res, dispatch, 'Dispatch marked as departed. Shipment is in transit.');
  } catch (error) {
    next(error);
  }
};

export const recordDeliveryConfirmation = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params; // dispatchId
    const {
      receiverName,
      receiverRole,
      itemsReceivedAccepted,
      itemsMissing = 0,
      itemsDamaged = 0,
      notes,
    } = req.body;

    const dispatch = await Dispatch.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    });

    if (!dispatch) {
      sendError(res, 'Dispatch not found.', 404);
      return;
    }

    // Client isolation check
    if (req.user!.role === 'client' && req.user!.clientId !== dispatch.clientId.toString()) {
      sendError(res, 'Forbidden: Cannot confirm delivery for another client.', 403);
      return;
    }

    // Check if confirmation already recorded
    const existingConfirmation = await DeliveryConfirmation.findOne({ dispatchId: dispatch._id });
    if (existingConfirmation) {
      sendError(res, 'Delivery receipt confirmation has already been recorded for this dispatch.', 409);
      return;
    }

    const itemsSent = dispatch.totalQuantity;
    const disputedQuantity = Math.max(0, itemsSent - itemsReceivedAccepted);

    let status: 'fully_accepted' | 'partial_receipt' | 'disputed' = 'fully_accepted';
    if (disputedQuantity > 0 || itemsMissing > 0 || itemsDamaged > 0) {
      status = disputedQuantity > 0 ? 'disputed' : 'partial_receipt';
    }

    const confirmation = await DeliveryConfirmation.create({
      workspaceId: req.user!.workspaceId,
      dispatchId: dispatch._id,
      clientId: dispatch.clientId,
      locationId: dispatch.locationId,
      confirmedByUserId: req.user!.role === 'client' ? req.user!.userId : null,
      receiverName,
      receiverRole,
      confirmationTimestamp: new Date(),
      itemsSent,
      itemsReceivedAccepted,
      itemsMissing,
      itemsDamaged,
      disputedQuantity,
      status,
      notes,
    });

    // Update dispatch status accordingly
    if (status === 'fully_accepted') {
      dispatch.status = 'delivered';
    } else {
      dispatch.status = 'delivery_disputed';
    }
    dispatch.deliveredAt = new Date();
    await dispatch.save();

    // Record ledger movements
    await InventoryMovement.create({
      workspaceId: req.user!.workspaceId,
      movementType: 'CLIENT_CONFIRM',
      clientId: dispatch.clientId,
      categoryId: dispatch._id as any,
      quantity: itemsReceivedAccepted,
      sourceRefType: 'DeliveryConfirmation',
      sourceRefId: dispatch.dispatchNumber,
      notes: `Client confirmed receipt: ${itemsReceivedAccepted} accepted by ${receiverName} (${receiverRole})`,
      performedBy: req.user!.userId,
    });

    if (disputedQuantity > 0) {
      await InventoryMovement.create({
        workspaceId: req.user!.workspaceId,
        movementType: 'CLIENT_DISPUTE',
        clientId: dispatch.clientId,
        categoryId: dispatch._id as any,
        quantity: disputedQuantity,
        sourceRefType: 'DeliveryConfirmation',
        sourceRefId: dispatch.dispatchNumber,
        notes: `Delivery discrepancy: ${disputedQuantity} items missing/disputed during client receipt confirmation`,
        performedBy: req.user!.userId,
      });
    }

    sendSuccess(
      res,
      { confirmation, dispatch },
      `Delivery confirmation recorded with status: ${status}.`,
      201
    );
  } catch (error) {
    next(error);
  }
};

export const getDispatches = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { clientId, status, page = 1, limit = 50 } = req.query;
    const query: any = { workspaceId: req.user!.workspaceId };

    if (req.user!.role === 'client') {
      query.clientId = req.user!.clientId;
    } else if (clientId) {
      query.clientId = clientId;
    }

    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [dispatches, total] = await Promise.all([
      Dispatch.find(query)
        .populate('clientId', 'organizationName clientCode')
        .populate('locationId', 'locationName locationCode')
        .populate('deliveryStaffId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Dispatch.countDocuments(query),
    ]);

    // Attach confirmation details where present
    const dispatchIds = dispatches.map((d) => d._id);
    const confirmations = await DeliveryConfirmation.find({ dispatchId: { $in: dispatchIds } });
    const confMap = new Map(confirmations.map((c) => [c.dispatchId.toString(), c]));

    const enriched = dispatches.map((d) => {
      const doc = d.toObject();
      return {
        ...doc,
        confirmation: confMap.get(d._id.toString()) || null,
      };
    });

    sendSuccess(res, enriched, 'Dispatches retrieved', 200, {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

export const getDispatchById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const dispatch = await Dispatch.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    })
      .populate('clientId')
      .populate('locationId')
      .populate('deliveryStaffId', 'name');

    if (!dispatch) {
      sendError(res, 'Dispatch not found.', 404);
      return;
    }

    const items = await DispatchItem.find({ dispatchId: dispatch._id }).populate('categoryId');
    const confirmation = await DeliveryConfirmation.findOne({ dispatchId: dispatch._id });

    sendSuccess(res, { dispatch, items, confirmation }, 'Dispatch details retrieved');
  } catch (error) {
    next(error);
  }
};
