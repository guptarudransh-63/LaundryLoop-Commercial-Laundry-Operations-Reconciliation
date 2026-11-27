import { Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Collection } from '../models/Collection.js';
import { Bag } from '../models/Bag.js';
import { ItemCategory } from '../models/ItemCategory.js';
import { IntakeCount } from '../models/IntakeCount.js';
import { InventoryMovement } from '../models/InventoryMovement.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

// --- Category Controllers ---
export const getCategories = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const categories = await ItemCategory.find({
      workspaceId: req.user!.workspaceId,
      isActive: true,
    }).sort({ name: 1 });
    sendSuccess(res, categories, 'Categories retrieved');
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { code, name, defaultUnitPrice, unit = 'piece', description } = req.body;
    const existing = await ItemCategory.findOne({
      workspaceId: req.user!.workspaceId,
      code: code.toUpperCase(),
    });
    if (existing) {
      sendError(res, `Category code '${code}' already exists.`, 409);
      return;
    }

    const cat = await ItemCategory.create({
      workspaceId: req.user!.workspaceId,
      code: code.toUpperCase(),
      name,
      defaultUnitPrice: Number(defaultUnitPrice),
      unit,
      description,
    });

    sendSuccess(res, cat, 'Item category created', 201);
  } catch (error) {
    next(error);
  }
};

// --- Collection Controllers ---
const createCollectionSchema = z.object({
  clientId: z.string(),
  locationId: z.string(),
  collectionDate: z.string().optional(),
  vehicleReference: z.string().optional(),
  expectedBagCount: z.number().min(1),
  notes: z.string().optional(),
});

export const createCollection = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = createCollectionSchema.parse(req.body);

    // Generate unique human-readable collection number
    const count = await Collection.countDocuments({ workspaceId: req.user!.workspaceId });
    const year = new Date().getFullYear();
    const collectionNumber = `COL-${year}-${String(count + 1).padStart(4, '0')}`;

    const collection = await Collection.create({
      workspaceId: req.user!.workspaceId,
      collectionNumber,
      clientId: data.clientId,
      locationId: data.locationId,
      collectionDate: data.collectionDate ? new Date(data.collectionDate) : new Date(),
      pickupStaffId: req.user!.userId,
      vehicleReference: data.vehicleReference,
      expectedBagCount: data.expectedBagCount,
      actualBagCount: 0,
      notes: data.notes,
      status: 'scheduled',
    });

    sendSuccess(res, collection, 'Collection scheduled successfully.', 201);
  } catch (error) {
    next(error);
  }
};

export const getCollections = async (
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
    const [collections, total] = await Promise.all([
      Collection.find(query)
        .populate('clientId', 'organizationName clientCode')
        .populate('locationId', 'locationName locationCode')
        .populate('pickupStaffId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Collection.countDocuments(query),
    ]);

    sendSuccess(res, collections, 'Collections retrieved', 200, {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

export const getCollectionById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const collection = await Collection.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    })
      .populate('clientId')
      .populate('locationId')
      .populate('pickupStaffId', 'name');

    if (!collection) {
      sendError(res, 'Collection not found.', 404);
      return;
    }

    const bags = await Bag.find({ collectionId: collection._id });
    const counts = await IntakeCount.find({ collectionId: collection._id }).populate('categoryId');

    sendSuccess(res, { collection, bags, counts }, 'Collection retrieved');
  } catch (error) {
    next(error);
  }
};

// --- Bag Registration Controllers ---
const registerBagSchema = z.object({
  collectionId: z.string(),
  bagType: z.string().default('standard_canvas'),
  sealTagNumber: z.string().optional(),
  notes: z.string().optional(),
});

export const registerBag = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = registerBagSchema.parse(req.body);

    const collection = await Collection.findOne({
      _id: data.collectionId,
      workspaceId: req.user!.workspaceId,
    });

    if (!collection) {
      sendError(res, 'Collection not found.', 404);
      return;
    }

    // Auto-generate unique bag identifier
    const totalBags = await Bag.countDocuments({ workspaceId: req.user!.workspaceId });
    const bagCode = `BAG-${String(totalBags + 1).padStart(5, '0')}`;
    const qrCodeData = `LL:BAG:${bagCode}`;

    const bag = await Bag.create({
      workspaceId: req.user!.workspaceId,
      bagCode,
      qrCodeData,
      collectionId: collection._id,
      clientId: collection.clientId,
      locationId: collection.locationId,
      bagType: data.bagType,
      sealTagNumber: data.sealTagNumber,
      intakeTimestamp: new Date(),
      status: 'registered',
      notes: data.notes,
    });

    // Update actual bag count on collection
    collection.actualBagCount += 1;
    if (collection.status === 'scheduled') {
      collection.status = 'received_at_facility';
    }
    await collection.save();

    sendSuccess(res, bag, 'Bag registered successfully.', 201);
  } catch (error) {
    next(error);
  }
};

export const getBags = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { collectionId, clientId, status, page = 1, limit = 50 } = req.query;
    const query: any = { workspaceId: req.user!.workspaceId };

    if (req.user!.role === 'client') {
      query.clientId = req.user!.clientId;
    } else if (clientId) {
      query.clientId = clientId;
    }

    if (collectionId) query.collectionId = collectionId;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [bags, total] = await Promise.all([
      Bag.find(query)
        .populate('clientId', 'organizationName clientCode')
        .populate('locationId', 'locationName locationCode')
        .populate('collectionId', 'collectionNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Bag.countDocuments(query),
    ]);

    sendSuccess(res, bags, 'Bags retrieved', 200, {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

// --- Item Counting Controllers ---
const recordCountSchema = z.object({
  bagId: z.string(),
  categoryId: z.string(),
  expectedQuantity: z.number().min(0).default(0),
  countedQuantity: z.number().min(0),
  countMethod: z.enum(['manual', 'barcode', 'weight_derived']).default('manual'),
  notes: z.string().optional(),
});

export const recordItemCount = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = recordCountSchema.parse(req.body);

    const bag = await Bag.findOne({ _id: data.bagId, workspaceId: req.user!.workspaceId });
    if (!bag) {
      sendError(res, 'Bag not found.', 404);
      return;
    }

    // Check if count already recorded for this bag and category
    const existingCount = await IntakeCount.findOne({
      bagId: bag._id,
      categoryId: data.categoryId,
    });

    if (existingCount) {
      sendError(
        res,
        'Item count already recorded for this category in this bag. Use the Adjustment endpoint to modify verified counts.',
        409
      );
      return;
    }

    const hasDiscrepancy =
      data.expectedQuantity > 0 && data.expectedQuantity !== data.countedQuantity;

    const intakeCount = await IntakeCount.create({
      workspaceId: req.user!.workspaceId,
      collectionId: bag.collectionId,
      bagId: bag._id,
      clientId: bag.clientId,
      categoryId: data.categoryId,
      expectedQuantity: data.expectedQuantity,
      countedQuantity: data.countedQuantity,
      allocatedToBatchQuantity: 0,
      countedBy: req.user!.userId,
      countTimestamp: new Date(),
      countMethod: data.countMethod,
      status: 'verified',
      hasDiscrepancy,
      notes: data.notes,
      adjustments: [],
    });

    // Update bag status
    bag.status = 'sorted';
    await bag.save();

    // Create immutable Inventory Movement Ledger entry
    await InventoryMovement.create({
      workspaceId: req.user!.workspaceId,
      movementType: 'INTAKE_RECEIVE',
      clientId: bag.clientId,
      locationId: bag.locationId,
      categoryId: data.categoryId,
      quantity: data.countedQuantity,
      sourceRefType: 'Bag',
      sourceRefId: bag.bagCode,
      notes: `Intake count recorded for bag ${bag.bagCode}`,
      performedBy: req.user!.userId,
    });

    sendSuccess(res, intakeCount, 'Item count recorded and ledger updated.', 201);
  } catch (error) {
    next(error);
  }
};

const adjustCountSchema = z.object({
  newQuantity: z.number().min(0),
  reason: z.string().min(5, 'A clear documented reason is required for adjustments'),
});

export const adjustItemCount = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params; // intakeCount id
    const { newQuantity, reason } = adjustCountSchema.parse(req.body);

    const count = await IntakeCount.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    });

    if (!count) {
      sendError(res, 'Intake count record not found.', 404);
      return;
    }

    // Safety check: Cannot reduce counted quantity below what has already been allocated to batches
    if (newQuantity < count.allocatedToBatchQuantity) {
      sendError(
        res,
        `Cannot adjust quantity to ${newQuantity}: ${count.allocatedToBatchQuantity} items are already allocated to active wash batches.`,
        400
      );
      return;
    }

    const previousQuantity = count.countedQuantity;
    count.adjustments.push({
      previousQuantity,
      newQuantity,
      reason,
      adjustedBy: new mongoose.Types.ObjectId(req.user!.userId),
      adjustedAt: new Date(),
    });

    count.countedQuantity = newQuantity;
    count.status = 'adjusted';
    count.hasDiscrepancy = count.expectedQuantity > 0 && count.expectedQuantity !== newQuantity;
    await count.save();

    // Record adjustment in Inventory Movement Ledger
    await InventoryMovement.create({
      workspaceId: req.user!.workspaceId,
      movementType: 'COUNT_ADJUSTMENT',
      clientId: count.clientId,
      categoryId: count.categoryId,
      quantity: Math.abs(newQuantity - previousQuantity),
      sourceRefType: 'Bag',
      sourceRefId: count.bagId.toString(),
      notes: `Count adjusted from ${previousQuantity} to ${newQuantity}. Reason: ${reason}`,
      performedBy: req.user!.userId,
    });

    sendSuccess(res, count, 'Intake count successfully adjusted with complete audit record.');
  } catch (error) {
    next(error);
  }
};
