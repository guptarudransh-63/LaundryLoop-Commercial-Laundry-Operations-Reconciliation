import { Response, NextFunction } from 'express';
import { Collection } from '../models/Collection.js';
import { Bag } from '../models/Bag.js';
import { IntakeCount } from '../models/IntakeCount.js';
import { ProcessingBatch } from '../models/ProcessingBatch.js';
import { QualityInspection } from '../models/QualityInspection.js';
import { Dispatch } from '../models/Dispatch.js';
import { DeliveryConfirmation } from '../models/DeliveryConfirmation.js';
import { ReconciliationItem } from '../models/ReconciliationItem.js';
import { Invoice } from '../models/Invoice.js';
import { Payment } from '../models/Payment.js';
import { InventoryMovement } from '../models/InventoryMovement.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';

export const getDashboardSummary = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const workspaceId = req.user!.workspaceId;
    const isClient = req.user!.role === 'client';
    const clientId = isClient ? req.user!.clientId : null;

    const baseQuery: any = { workspaceId };
    if (clientId) baseQuery.clientId = clientId;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      collectionsToday,
      totalBags,
      intakeAgg,
      activeBatches,
      qcAgg,
      dispatches,
      openDiscrepancies,
      invoicesAgg,
      paymentsAgg,
    ] = await Promise.all([
      Collection.countDocuments({ ...baseQuery, createdAt: { $gte: today } }),
      Bag.countDocuments(baseQuery),
      IntakeCount.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: null,
            totalReceived: { $sum: '$countedQuantity' },
            allocatedToBatch: { $sum: '$allocatedToBatchQuantity' },
          },
        },
      ]),
      isClient ? 0 : ProcessingBatch.countDocuments({
        workspaceId,
        status: { $in: ['washing', 'drying', 'finishing'] },
      }),
      QualityInspection.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: null,
            passed: { $sum: '$quantityPassed' },
            rewash: { $sum: '$quantityRewash' },
            damaged: { $sum: '$quantityDamaged' },
          },
        },
      ]),
      Dispatch.find(baseQuery),
      ReconciliationItem.countDocuments({
        ...baseQuery,
        status: { $in: ['disputed', 'mismatch'] },
      }),
      Invoice.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: null,
            totalInvoiced: { $sum: '$totalAmount' },
            totalBalanceDue: { $sum: '$balanceDue' },
            totalCount: { $sum: 1 },
          },
        },
      ]),
      Payment.aggregate([
        { $match: baseQuery },
        { $group: { _id: null, totalCollected: { $sum: '$amount' } } },
      ]),
    ]);

    const totalReceived = intakeAgg[0]?.totalReceived || 0;
    const totalAllocated = intakeAgg[0]?.allocatedToBatch || 0;
    const passedQC = qcAgg[0]?.passed || 0;
    const rewash = qcAgg[0]?.rewash || 0;
    const damaged = qcAgg[0]?.damaged || 0;

    const totalDispatched = dispatches.reduce((acc, d) => acc + d.totalQuantity, 0);
    const inTransitCount = dispatches.filter((d) => d.status === 'dispatched').length;
    const deliveredCount = dispatches.filter((d) => d.status === 'delivered').length;

    const invoicedRevenue = invoicesAgg[0]?.totalInvoiced || 0;
    const outstandingReceivables = invoicesAgg[0]?.totalBalanceDue || 0;
    const paymentsCollected = paymentsAgg[0]?.totalCollected || 0;
    const invoicesIssuedCount = invoicesAgg[0]?.totalCount || 0;

    const operationalMetrics = {
      collectionsToday,
      totalBags,
      totalReceived,
      unallocatedIntake: Math.max(0, totalReceived - totalAllocated),
      activeBatches,
      awaitingQC: Math.max(0, totalAllocated - (passedQC + damaged)),
      rewashItems: rewash,
      passedQC,
      totalDispatched,
      inTransitDispatches: inTransitCount,
      completedDeliveries: deliveredCount,
      openDiscrepancies,
    };

    const financialMetrics = {
      invoicesIssuedCount,
      invoicedRevenue,
      paymentsCollected,
      outstandingReceivables,
    };

    sendSuccess(
      res,
      { operational: operationalMetrics, financial: financialMetrics },
      'Dashboard metrics retrieved from database.'
    );
  } catch (error) {
    next(error);
  }
};

export const getReportsData = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const workspaceId = req.user!.workspaceId;
    const isClient = req.user!.role === 'client';
    const clientId = isClient ? req.user!.clientId : null;

    const baseQuery: any = { workspaceId };
    if (clientId) baseQuery.clientId = clientId;

    const [movements, recentBatches, exceptionsList, recentInvoices] = await Promise.all([
      InventoryMovement.find(baseQuery)
        .populate('clientId', 'organizationName clientCode')
        .populate('categoryId', 'name code')
        .populate('performedBy', 'name')
        .sort({ createdAt: -1 })
        .limit(50),
      isClient ? [] : ProcessingBatch.find({ workspaceId })
        .populate('assignedStaffId', 'name')
        .sort({ createdAt: -1 })
        .limit(20),
      QualityInspection.find({ ...baseQuery, $or: [{ quantityDamaged: { $gt: 0 } }, { quantityRewash: { $gt: 0 } }] })
        .populate('clientId', 'organizationName')
        .populate('categoryId', 'name')
        .sort({ createdAt: -1 })
        .limit(20),
      Invoice.find(baseQuery)
        .populate('clientId', 'organizationName clientCode')
        .sort({ createdAt: -1 })
        .limit(20),
    ]);

    sendSuccess(
      res,
      {
        movements,
        batches: recentBatches,
        exceptions: exceptionsList,
        invoices: recentInvoices,
      },
      'Reports aggregated from persistent ledger'
    );
  } catch (error) {
    next(error);
  }
};
