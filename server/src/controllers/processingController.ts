import { Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { ProcessingBatch, BatchStatus, ProcessingMethod } from '../models/ProcessingBatch.js';
import { BatchAllocation } from '../models/BatchAllocation.js';
import { IntakeCount } from '../models/IntakeCount.js';
import { InventoryMovement } from '../models/InventoryMovement.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

const VALID_TRANSITIONS: Record<BatchStatus, BatchStatus[]> = {
  created: ['awaiting_processing', 'cancelled'],
  awaiting_processing: ['washing', 'on_hold', 'cancelled'],
  washing: ['drying', 'on_hold'],
  drying: ['finishing', 'on_hold'],
  finishing: ['awaiting_qc', 'on_hold'],
  awaiting_qc: ['completed', 'on_hold'],
  completed: [],
  on_hold: ['awaiting_processing', 'washing', 'drying', 'finishing', 'awaiting_qc', 'cancelled'],
  cancelled: [],
};

export const createBatch = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { processingMethod, equipmentReference, isRewashBatch = false, notes } = req.body;

    const totalBatches = await ProcessingBatch.countDocuments({ workspaceId: req.user!.workspaceId });
    const year = new Date().getFullYear();
    const batchNumber = `BAT-${year}-${String(totalBatches + 1).padStart(4, '0')}`;

    const batch = await ProcessingBatch.create({
      workspaceId: req.user!.workspaceId,
      batchNumber,
      processingMethod: processingMethod || 'standard_wash',
      equipmentReference: equipmentReference || 'Washer #1',
      assignedStaffId: req.user!.userId,
      status: 'created',
      totalQuantity: 0,
      isRewashBatch: Boolean(isRewashBatch),
      notes,
    });

    sendSuccess(res, batch, 'Processing batch created', 201);
  } catch (error) {
    next(error);
  }
};

export const getBatches = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const query: any = { workspaceId: req.user!.workspaceId };
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [batches, total] = await Promise.all([
      ProcessingBatch.find(query)
        .populate('assignedStaffId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      ProcessingBatch.countDocuments(query),
    ]);

    sendSuccess(res, batches, 'Batches retrieved', 200, {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

export const getBatchById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const batch = await ProcessingBatch.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    }).populate('assignedStaffId', 'name');

    if (!batch) {
      sendError(res, 'Batch not found.', 404);
      return;
    }

    const allocations = await BatchAllocation.find({ batchId: batch._id })
      .populate('bagId', 'bagCode')
      .populate('clientId', 'organizationName clientCode')
      .populate('categoryId', 'name code');

    sendSuccess(res, { batch, allocations }, 'Batch details retrieved');
  } catch (error) {
    next(error);
  }
};

export const allocateItemsToBatch = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params; // batchId
    const { intakeCountId, quantity, isRewash = false } = req.body;

    const batch = await ProcessingBatch.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    });

    if (!batch) {
      sendError(res, 'Batch not found.', 404);
      return;
    }

    if (batch.status !== 'created' && batch.status !== 'awaiting_processing') {
      sendError(res, `Cannot allocate items to batch in '${batch.status}' status.`, 400);
      return;
    }

    const intakeCount = await IntakeCount.findOne({
      _id: intakeCountId,
      workspaceId: req.user!.workspaceId,
    });

    if (!intakeCount) {
      sendError(res, 'Intake count record not found.', 404);
      return;
    }

    // Mathematical verification of quantity availability
    const availableQuantity = intakeCount.countedQuantity - intakeCount.allocatedToBatchQuantity;
    if (quantity > availableQuantity) {
      sendError(
        res,
        `Allocation exceeds available items. Requested: ${quantity}, Available: ${availableQuantity} (Total Counted: ${intakeCount.countedQuantity}, Already Allocated: ${intakeCount.allocatedToBatchQuantity})`,
        400
      );
      return;
    }

    // Allocate
    intakeCount.allocatedToBatchQuantity += quantity;
    await intakeCount.save();

    batch.totalQuantity += quantity;
    if (batch.status === 'created') {
      batch.status = 'awaiting_processing';
    }
    await batch.save();

    const allocation = await BatchAllocation.create({
      workspaceId: req.user!.workspaceId,
      batchId: batch._id,
      bagId: intakeCount.bagId,
      intakeCountId: intakeCount._id,
      clientId: intakeCount.clientId,
      categoryId: intakeCount.categoryId,
      quantity,
      isRewash,
      status: 'active',
    });

    // Record in immutable Inventory Movement Ledger
    await InventoryMovement.create({
      workspaceId: req.user!.workspaceId,
      movementType: 'BATCH_ALLOCATE',
      clientId: intakeCount.clientId,
      categoryId: intakeCount.categoryId,
      quantity,
      sourceRefType: 'ProcessingBatch',
      sourceRefId: batch.batchNumber,
      notes: `Allocated ${quantity} items from bag to batch ${batch.batchNumber}`,
      performedBy: req.user!.userId,
    });

    sendSuccess(res, { allocation, batch }, 'Items successfully allocated to batch.', 201);
  } catch (error) {
    next(error);
  }
};

export const updateBatchStatus = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { nextStatus, notes } = req.body;

    const batch = await ProcessingBatch.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    });

    if (!batch) {
      sendError(res, 'Batch not found.', 404);
      return;
    }

    const currentStatus = batch.status;
    const allowed = VALID_TRANSITIONS[currentStatus] || [];

    if (!allowed.includes(nextStatus)) {
      sendError(
        res,
        `Invalid status transition from '${currentStatus}' to '${nextStatus}'. Allowed transitions: ${allowed.join(', ') || 'None (terminal state)'}`,
        400
      );
      return;
    }

    batch.status = nextStatus;
    if (notes) batch.notes = notes;

    if (nextStatus === 'washing' && !batch.startTime) {
      batch.startTime = new Date();
    } else if (nextStatus === 'completed') {
      batch.completionTime = new Date();
    }

    await batch.save();

    sendSuccess(res, batch, `Batch transitioned to ${nextStatus}.`);
  } catch (error) {
    next(error);
  }
};
