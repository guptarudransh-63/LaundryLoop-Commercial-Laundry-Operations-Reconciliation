import mongoose from 'mongoose';
import { IntakeCount } from '../models/IntakeCount.js';
import { BatchAllocation } from '../models/BatchAllocation.js';
import { QualityInspection } from '../models/QualityInspection.js';
import { DispatchItem } from '../models/DispatchItem.js';
import { Dispatch } from '../models/Dispatch.js';
import { DeliveryConfirmation } from '../models/DeliveryConfirmation.js';
import { ItemCategory } from '../models/ItemCategory.js';
import { ReconciliationStatement } from '../models/ReconciliationStatement.js';
import { ReconciliationItem, ReconciliationOutcomeStatus } from '../models/ReconciliationItem.js';

export interface CategoryReconciliationResult {
  categoryId: string;
  categoryName: string;
  categoryCode: string;
  receivedQty: number;
  allocatedProcessingQty: number;
  passedQty: number;
  rewashQty: number;
  damagedQty: number;
  eligibleDispatchQty: number;
  dispatchedQty: number;
  clientConfirmedQty: number;
  inTransitQty: number;
  disputedQty: number;
  mismatchQty: number;
  status: ReconciliationOutcomeStatus;
}

export class ReconciliationEngine {
  /**
   * Generates or recalculates a comprehensive reconciliation statement for a client and period.
   */
  static async computeClientStatement(
    workspaceId: string,
    clientId: string,
    periodStart: Date,
    periodEnd: Date,
    generatedByUserId: string,
    statementNotes?: string
  ) {
    const clientObjectId = new mongoose.Types.ObjectId(clientId);
    const workspaceObjectId = new mongoose.Types.ObjectId(workspaceId);

    // 1. Fetch all active categories
    const categories = await ItemCategory.find({ workspaceId: workspaceObjectId, isActive: true });

    const categoryResults: CategoryReconciliationResult[] = [];
    let grandTotals = {
      received: 0,
      processing: 0,
      passed: 0,
      rewash: 0,
      damaged: 0,
      missing: 0,
      dispatched: 0,
      confirmed: 0,
      inTransit: 0,
      disputed: 0,
      unresolvedVariance: 0,
    };

    for (const cat of categories) {
      const catId = cat._id;

      // 1. Received: Sum of verified intake counts
      const intakeAgg = await IntakeCount.aggregate([
        {
          $match: {
            workspaceId: workspaceObjectId,
            clientId: clientObjectId,
            categoryId: catId,
            createdAt: { $gte: periodStart, $lte: periodEnd },
          },
        },
        { $group: { _id: null, total: { $sum: '$countedQuantity' } } },
      ]);
      const receivedQty = intakeAgg[0]?.total || 0;

      // 2. Allocated to Processing
      const allocAgg = await BatchAllocation.aggregate([
        {
          $match: {
            workspaceId: workspaceObjectId,
            clientId: clientObjectId,
            categoryId: catId,
            createdAt: { $gte: periodStart, $lte: periodEnd },
          },
        },
        { $group: { _id: null, total: { $sum: '$quantity' } } },
      ]);
      const allocatedProcessingQty = allocAgg[0]?.total || 0;

      // 3. QC Inspections (Passed, Rewash, Damaged, Missing)
      const qcAgg = await QualityInspection.aggregate([
        {
          $match: {
            workspaceId: workspaceObjectId,
            clientId: clientObjectId,
            categoryId: catId,
            createdAt: { $gte: periodStart, $lte: periodEnd },
          },
        },
        {
          $group: {
            _id: null,
            passed: { $sum: '$quantityPassed' },
            rewash: { $sum: '$quantityRewash' },
            damaged: { $sum: '$quantityDamaged' },
            missing: { $sum: '$quantityMissing' },
          },
        },
      ]);
      const passedQty = qcAgg[0]?.passed || 0;
      const rewashQty = qcAgg[0]?.rewash || 0;
      const damagedQty = qcAgg[0]?.damaged || 0;
      const missingDuringQC = qcAgg[0]?.missing || 0;

      // 4. Dispatched: Sum of dispatch items
      const dispatchAgg = await DispatchItem.aggregate([
        {
          $match: {
            workspaceId: workspaceObjectId,
            clientId: clientObjectId,
            categoryId: catId,
            createdAt: { $gte: periodStart, $lte: periodEnd },
          },
        },
        { $group: { _id: null, total: { $sum: '$quantity' } } },
      ]);
      const dispatchedQty = dispatchAgg[0]?.total || 0;

      // 5. Eligible for dispatch: Passed minus already dispatched
      const eligibleDispatchQty = Math.max(0, passedQty - dispatchedQty);

      // 6. Client Confirmations & In-Transit
      // Find dispatches for this client and period
      const dispatches = await Dispatch.find({
        workspaceId: workspaceObjectId,
        clientId: clientObjectId,
        createdAt: { $gte: periodStart, $lte: periodEnd },
      });

      const dispatchIds = dispatches.map((d) => d._id);
      const inTransitDispatches = dispatches.filter((d) => d.status === 'dispatched');
      const inTransitDispatchIds = inTransitDispatches.map((d) => d._id);

      // In transit quantity for this category
      const inTransitAgg = await DispatchItem.aggregate([
        {
          $match: {
            dispatchId: { $in: inTransitDispatchIds },
            categoryId: catId,
          },
        },
        { $group: { _id: null, total: { $sum: '$quantity' } } },
      ]);
      const inTransitQty = inTransitAgg[0]?.total || 0;

      // Client confirmed accepted & disputed
      const confirmAgg = await DeliveryConfirmation.aggregate([
        {
          $match: {
            workspaceId: workspaceObjectId,
            clientId: clientObjectId,
            dispatchId: { $in: dispatchIds },
          },
        },
        {
          $group: {
            _id: null,
            accepted: { $sum: '$itemsReceivedAccepted' },
            missing: { $sum: '$itemsMissing' },
            disputed: { $sum: '$disputedQuantity' },
          },
        },
      ]);
      const clientConfirmedQty = confirmAgg[0]?.accepted || 0;
      const disputedQty = Math.max(confirmAgg[0]?.disputed || 0, confirmAgg[0]?.missing || 0);

      // Mathematical conservation formula:
      // An item is in one of:
      // (clientConfirmed) + (inTransit) + (eligibleDispatch) + (inProcessingNotQC'd) + (damaged) + (rewashActive)
      // Any remaining gap is an unrecorded mismatch.
      const unallocatedIntake = Math.max(0, receivedQty - allocatedProcessingQty);
      const activeInBatchNotInspected = Math.max(0, allocatedProcessingQty - (passedQty + damagedQty + missingDuringQC));
      
      const accountedInventory = 
        clientConfirmedQty + 
        inTransitQty + 
        eligibleDispatchQty + 
        activeInBatchNotInspected + 
        unallocatedIntake + 
        damagedQty + 
        missingDuringQC + 
        disputedQty;

      const mismatchQty = Math.max(0, receivedQty - accountedInventory);

      // Determine Outcome Status
      let status: ReconciliationOutcomeStatus = 'matched';
      if (disputedQty > 0) {
        status = 'disputed';
      } else if (mismatchQty > 0) {
        status = 'mismatch';
      } else if (inTransitQty > 0) {
        status = 'in_transit';
      } else if (eligibleDispatchQty > 0) {
        status = 'pending_dispatch';
      } else if (rewashQty > 0) {
        status = 'pending_rewash';
      } else if (activeInBatchNotInspected > 0) {
        status = 'pending_processing';
      } else if (damagedQty > 0) {
        status = 'damage_exception';
      }

      categoryResults.push({
        categoryId: catId.toString(),
        categoryName: cat.name,
        categoryCode: cat.code,
        receivedQty,
        allocatedProcessingQty,
        passedQty,
        rewashQty,
        damagedQty,
        eligibleDispatchQty,
        dispatchedQty,
        clientConfirmedQty,
        inTransitQty,
        disputedQty,
        mismatchQty,
        status,
      });

      grandTotals.received += receivedQty;
      grandTotals.processing += allocatedProcessingQty;
      grandTotals.passed += passedQty;
      grandTotals.rewash += rewashQty;
      grandTotals.damaged += damagedQty;
      grandTotals.missing += missingDuringQC;
      grandTotals.dispatched += dispatchedQty;
      grandTotals.confirmed += clientConfirmedQty;
      grandTotals.inTransit += inTransitQty;
      grandTotals.disputed += disputedQty;
      grandTotals.unresolvedVariance += mismatchQty + disputedQty;
    }

    // Statement number
    const count = await ReconciliationStatement.countDocuments({ workspaceId: workspaceObjectId });
    const year = new Date().getFullYear();
    const statementNumber = `REC-${year}-${String(count + 1).padStart(4, '0')}-${Date.now().toString().slice(-4)}`;

    const statementStatus =
      grandTotals.disputed > 0 || grandTotals.unresolvedVariance > 0
        ? 'under_investigation'
        : 'generated';

    const statement = await ReconciliationStatement.create({
      workspaceId: workspaceObjectId,
      statementNumber,
      clientId: clientObjectId,
      periodStart,
      periodEnd,
      summaryTotals: grandTotals,
      status: statementStatus,
      generatedBy: new mongoose.Types.ObjectId(generatedByUserId),
      notes: statementNotes,
    });

    // Save items
    const statementItems = await Promise.all(
      categoryResults.map((r) =>
        ReconciliationItem.create({
          workspaceId: workspaceObjectId,
          statementId: statement._id,
          categoryId: new mongoose.Types.ObjectId(r.categoryId),
          receivedQty: r.receivedQty,
          allocatedProcessingQty: r.allocatedProcessingQty,
          passedQty: r.passedQty,
          rewashQty: r.rewashQty,
          damagedQty: r.damagedQty,
          eligibleDispatchQty: r.eligibleDispatchQty,
          dispatchedQty: r.dispatchedQty,
          clientConfirmedQty: r.clientConfirmedQty,
          inTransitQty: r.inTransitQty,
          disputedQty: r.disputedQty,
          mismatchQty: r.mismatchQty,
          status: r.status,
        })
      )
    );

    return { statement, items: statementItems };
  }
}
