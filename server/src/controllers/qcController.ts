import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { QualityInspection } from '../models/QualityInspection.js';
import { ProcessingBatch } from '../models/ProcessingBatch.js';
import { ExceptionRecord } from '../models/ExceptionRecord.js';
import { InventoryMovement } from '../models/InventoryMovement.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

const inspectionSchema = z.object({
  batchId: z.string(),
  clientId: z.string(),
  categoryId: z.string(),
  quantityInspected: z.number().min(1),
  quantityPassed: z.number().min(0),
  quantityRewash: z.number().min(0).default(0),
  quantityDamaged: z.number().min(0).default(0),
  quantityMissing: z.number().min(0).default(0),
  reasonCodes: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

export const recordInspection = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = inspectionSchema.parse(req.body);

    // Mathematical integrity check: Sum of outcomes MUST equal total inspected
    const totalOutcomes =
      data.quantityPassed + data.quantityRewash + data.quantityDamaged + data.quantityMissing;

    if (totalOutcomes !== data.quantityInspected) {
      sendError(
        res,
        `Validation failed: Sum of outcomes (${totalOutcomes}) does not equal quantity inspected (${data.quantityInspected}). Passed: ${data.quantityPassed}, Rewash: ${data.quantityRewash}, Damaged: ${data.quantityDamaged}, Missing: ${data.quantityMissing}`,
        400
      );
      return;
    }

    const batch = await ProcessingBatch.findOne({
      _id: data.batchId,
      workspaceId: req.user!.workspaceId,
    });

    if (!batch) {
      sendError(res, 'Processing batch not found.', 404);
      return;
    }

    const inspection = await QualityInspection.create({
      workspaceId: req.user!.workspaceId,
      batchId: batch._id,
      clientId: data.clientId,
      categoryId: data.categoryId,
      quantityInspected: data.quantityInspected,
      quantityPassed: data.quantityPassed,
      quantityRewash: data.quantityRewash,
      quantityDamaged: data.quantityDamaged,
      quantityMissing: data.quantityMissing,
      reasonCodes: data.reasonCodes,
      inspectorStaffId: req.user!.userId,
      inspectionTimestamp: new Date(),
      notes: data.notes,
    });

    // Record ledger movements for each distinct physical state outcome:
    if (data.quantityPassed > 0) {
      await InventoryMovement.create({
        workspaceId: req.user!.workspaceId,
        movementType: 'QC_PASS',
        clientId: data.clientId,
        categoryId: data.categoryId,
        quantity: data.quantityPassed,
        sourceRefType: 'QualityInspection',
        sourceRefId: inspection._id.toString(),
        notes: `QC passed for batch ${batch.batchNumber}`,
        performedBy: req.user!.userId,
      });
    }

    if (data.quantityRewash > 0) {
      await InventoryMovement.create({
        workspaceId: req.user!.workspaceId,
        movementType: 'QC_REWASH',
        clientId: data.clientId,
        categoryId: data.categoryId,
        quantity: data.quantityRewash,
        sourceRefType: 'QualityInspection',
        sourceRefId: inspection._id.toString(),
        notes: `Rewash required for ${data.quantityRewash} items. Reasons: ${data.reasonCodes.join(', ')}`,
        performedBy: req.user!.userId,
      });
    }

    if (data.quantityDamaged > 0) {
      await InventoryMovement.create({
        workspaceId: req.user!.workspaceId,
        movementType: 'QC_DAMAGE',
        clientId: data.clientId,
        categoryId: data.categoryId,
        quantity: data.quantityDamaged,
        sourceRefType: 'QualityInspection',
        sourceRefId: inspection._id.toString(),
        notes: `Damaged during processing. Reasons: ${data.reasonCodes.join(', ')}`,
        performedBy: req.user!.userId,
      });

      // Create Exception Record for damaged goods
      await ExceptionRecord.create({
        workspaceId: req.user!.workspaceId,
        exceptionType: 'damaged',
        clientId: data.clientId,
        batchId: batch._id,
        categoryId: data.categoryId,
        quantity: data.quantityDamaged,
        reason: data.reasonCodes.join(', ') || 'Damage detected during inspection',
        isBillableToLaundry: false,
        resolutionStatus: 'reported',
        reportedBy: req.user!.userId,
        notes: data.notes,
      });
    }

    if (data.quantityMissing > 0) {
      await InventoryMovement.create({
        workspaceId: req.user!.workspaceId,
        movementType: 'QC_MISSING',
        clientId: data.clientId,
        categoryId: data.categoryId,
        quantity: data.quantityMissing,
        sourceRefType: 'QualityInspection',
        sourceRefId: inspection._id.toString(),
        notes: `Items missing in processing`,
        performedBy: req.user!.userId,
      });

      await ExceptionRecord.create({
        workspaceId: req.user!.workspaceId,
        exceptionType: 'missing',
        clientId: data.clientId,
        batchId: batch._id,
        categoryId: data.categoryId,
        quantity: data.quantityMissing,
        reason: 'Unaccounted shortage post-wash cycle',
        isBillableToLaundry: false,
        resolutionStatus: 'reported',
        reportedBy: req.user!.userId,
      });
    }

    // Auto-complete batch if inspection covers the batch
    if (batch.status === 'awaiting_qc') {
      batch.status = 'completed';
      batch.completionTime = new Date();
      await batch.save();
    }

    sendSuccess(
      res,
      inspection,
      'Quality inspection recorded and inventory movements dispatched to ledger.',
      201
    );
  } catch (error) {
    next(error);
  }
};

export const getInspections = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { batchId, clientId, page = 1, limit = 50 } = req.query;
    const query: any = { workspaceId: req.user!.workspaceId };

    if (batchId) query.batchId = batchId;
    if (clientId) query.clientId = clientId;

    const skip = (Number(page) - 1) * Number(limit);
    const [inspections, total] = await Promise.all([
      QualityInspection.find(query)
        .populate('batchId', 'batchNumber processingMethod equipmentReference')
        .populate('clientId', 'organizationName clientCode')
        .populate('categoryId', 'name code')
        .populate('inspectorStaffId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      QualityInspection.countDocuments(query),
    ]);

    sendSuccess(res, inspections, 'Inspections retrieved', 200, {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

export const getExceptions = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const exceptions = await ExceptionRecord.find({
      workspaceId: req.user!.workspaceId,
    })
      .populate('clientId', 'organizationName clientCode')
      .populate('categoryId', 'name code')
      .populate('reportedBy', 'name')
      .sort({ createdAt: -1 });

    sendSuccess(res, exceptions, 'Exception records retrieved');
  } catch (error) {
    next(error);
  }
};
