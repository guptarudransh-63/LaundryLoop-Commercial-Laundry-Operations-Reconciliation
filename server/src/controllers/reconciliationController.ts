import { Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { ReconciliationStatement } from '../models/ReconciliationStatement.js';
import { ReconciliationItem } from '../models/ReconciliationItem.js';
import { ReconciliationResolution } from '../models/ReconciliationResolution.js';
import { InventoryMovement } from '../models/InventoryMovement.js';
import { ReconciliationEngine } from '../services/reconciliationService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

const generateSchema = z.object({
  clientId: z.string(),
  periodStart: z.string(),
  periodEnd: z.string(),
  notes: z.string().optional(),
});

export const generateStatement = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = generateSchema.parse(req.body);

    const result = await ReconciliationEngine.computeClientStatement(
      req.user!.workspaceId,
      data.clientId,
      new Date(data.periodStart),
      new Date(data.periodEnd),
      req.user!.userId,
      data.notes
    );

    sendSuccess(res, result, 'Reconciliation statement generated.', 201);
  } catch (error) {
    next(error);
  }
};

export const getStatements = async (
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
    const [statements, total] = await Promise.all([
      ReconciliationStatement.find(query)
        .populate('clientId', 'organizationName clientCode')
        .populate('generatedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      ReconciliationStatement.countDocuments(query),
    ]);

    sendSuccess(res, statements, 'Reconciliation statements retrieved', 200, {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

export const getStatementById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const statement = await ReconciliationStatement.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    })
      .populate('clientId')
      .populate('generatedBy', 'name');

    if (!statement) {
      sendError(res, 'Reconciliation statement not found.', 404);
      return;
    }

    const items = await ReconciliationItem.find({ statementId: statement._id }).populate('categoryId');
    const resolutions = await ReconciliationResolution.find({ statementId: statement._id })
      .populate('reconciliationItemId')
      .populate('responsibleStaffId', 'name')
      .populate('resolvedBy', 'name');

    sendSuccess(res, { statement, items, resolutions }, 'Statement details retrieved');
  } catch (error) {
    next(error);
  }
};

const resolveSchema = z.object({
  statementId: z.string(),
  reconciliationItemId: z.string(),
  discrepancyType: z.enum(['shortage_in_transit', 'damaged_in_transit', 'processing_loss', 'counting_error']),
  discrepancyQuantity: z.number().min(1),
  authorizedAdjustmentQuantity: z.number().default(0),
  resolutionReason: z.string().min(5),
  investigationNotes: z.string().optional(),
});

export const recordResolution = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = resolveSchema.parse(req.body);

    const resolution = await ReconciliationResolution.create({
      workspaceId: req.user!.workspaceId,
      statementId: data.statementId,
      reconciliationItemId: data.reconciliationItemId,
      discrepancyType: data.discrepancyType,
      discrepancyQuantity: data.discrepancyQuantity,
      authorizedAdjustmentQuantity: data.authorizedAdjustmentQuantity,
      resolutionReason: data.resolutionReason,
      investigationNotes: data.investigationNotes,
      status: 'resolved',
      resolvedBy: req.user!.userId,
      resolvedAt: new Date(),
    });

    // Update reconciliation item status
    const item = await ReconciliationItem.findById(data.reconciliationItemId);
    if (item) {
      item.status = 'resolved';
      await item.save();
    }

    // Update statement status if all items resolved
    const unresolvedItems = await ReconciliationItem.countDocuments({
      statementId: data.statementId,
      status: { $in: ['mismatch', 'disputed'] },
    });

    if (unresolvedItems === 0) {
      await ReconciliationStatement.findByIdAndUpdate(data.statementId, { status: 'resolved' });
    }

    // Record in ledger
    await InventoryMovement.create({
      workspaceId: req.user!.workspaceId,
      movementType: 'RECONCILIATION_RESOLUTION',
      clientId: item?.statementId as any,
      categoryId: item?.categoryId as any,
      quantity: data.discrepancyQuantity,
      sourceRefType: 'QualityInspection',
      sourceRefId: resolution._id.toString(),
      notes: `Discrepancy resolved: ${data.resolutionReason}. Adjustment: ${data.authorizedAdjustmentQuantity}`,
      performedBy: req.user!.userId,
    });

    sendSuccess(res, resolution, 'Discrepancy resolution recorded with full audit history.', 201);
  } catch (error) {
    next(error);
  }
};

export const exportStatementCsv = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const statement = await ReconciliationStatement.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    }).populate('clientId', 'organizationName clientCode');

    if (!statement) {
      sendError(res, 'Statement not found.', 404);
      return;
    }

    const items = await ReconciliationItem.find({ statementId: statement._id }).populate('categoryId', 'name code');

    const headers = [
      'Category Code',
      'Category Name',
      'Received',
      'In Processing',
      'QC Passed',
      'QC Rewash',
      'QC Damaged',
      'Eligible Dispatch',
      'Dispatched',
      'Client Confirmed',
      'In Transit',
      'Disputed / Shortage',
      'Outcome Status',
    ];

    const rows = items.map((i: any) => [
      `"${i.categoryId?.code || 'N/A'}"`,
      `"${i.categoryId?.name || 'Category'}"`,
      i.receivedQty,
      i.allocatedProcessingQty,
      i.passedQty,
      i.rewashQty,
      i.damagedQty,
      i.eligibleDispatchQty,
      i.dispatchedQty,
      i.clientConfirmedQty,
      i.inTransitQty,
      i.disputedQty,
      `"${i.status.toUpperCase()}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Reconciliation_${statement.statementNumber}.csv"`
    );
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
