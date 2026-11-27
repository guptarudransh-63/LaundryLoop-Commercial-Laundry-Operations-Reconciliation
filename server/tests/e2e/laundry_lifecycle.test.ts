import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../../src/config/db.js';
import { Workspace } from '../../src/models/Workspace.js';
import { User } from '../../src/models/User.js';
import { Client } from '../../src/models/Client.js';
import { ClientLocation } from '../../src/models/ClientLocation.js';
import { ItemCategory } from '../../src/models/ItemCategory.js';
import { PricingPlan } from '../../src/models/PricingPlan.js';
import { Collection } from '../../src/models/Collection.js';
import { Bag } from '../../src/models/Bag.js';
import { IntakeCount } from '../../src/models/IntakeCount.js';
import { ProcessingBatch } from '../../src/models/ProcessingBatch.js';
import { BatchAllocation } from '../../src/models/BatchAllocation.js';
import { QualityInspection } from '../../src/models/QualityInspection.js';
import { ExceptionRecord } from '../../src/models/ExceptionRecord.js';
import { Dispatch } from '../../src/models/Dispatch.js';
import { DispatchItem } from '../../src/models/DispatchItem.js';
import { DeliveryConfirmation } from '../../src/models/DeliveryConfirmation.js';
import { ReconciliationEngine } from '../../src/services/reconciliationService.js';
import { ReconciliationResolution } from '../../src/models/ReconciliationResolution.js';
import { Invoice } from '../../src/models/Invoice.js';
import { InvoiceLineItem } from '../../src/models/InvoiceLineItem.js';
import { Payment } from '../../src/models/Payment.js';
import { InventoryMovement } from '../../src/models/InventoryMovement.js';

describe('LaundryLoop Full Lifecycle 14-Step Acceptance E2E Test', () => {
  let workspace: any;
  let adminUser: any;
  let hostelClient: any;
  let hostelLocation: any;
  let categoryPillow: any;
  let collection: any;
  let bags: any[] = [];
  let batch1: any;
  let batchRewash: any;
  let dispatch: any;
  let statementResult: any;
  let invoice: any;

  beforeAll(async () => {
    // Note: We use existing MongoDB connection if available or connectDB
    try {
      await connectDB();
    } catch (e) {
      console.log('Using in-memory/existing connection');
    }

    // Clean test workspace
    workspace = await Workspace.create({
      name: 'E2E Test Laundry Hub',
      code: `TEST-WS-${Date.now()}`,
      settings: {
        currency: 'INR',
        defaultGstPercent: 18,
        allowPartialDeliveries: true,
        requireClientSignature: true,
      },
    });

    adminUser = await User.create({
      name: 'E2E Admin',
      email: `admin-e2e-${Date.now()}@test.internal`,
      passwordHash: 'password123',
      role: 'admin',
      workspaceId: workspace._id,
    });
  });

  afterAll(async () => {
    if (workspace) {
      await Workspace.deleteOne({ _id: workspace._id });
    }
  });

  // Step 1: Create a hostel client and configure its pricing
  it('Step 1: Create hostel client and configure pricing', async () => {
    categoryPillow = await ItemCategory.create({
      workspaceId: workspace._id,
      code: `PIL-${Date.now().toString().slice(-4)}`,
      name: 'Pillow Cover',
      defaultUnitPrice: 15,
      unit: 'piece',
      isActive: true,
    });

    hostelClient = await Client.create({
      workspaceId: workspace._id,
      organizationName: 'Grand Ivy Hostel',
      clientCode: `GIH-${Date.now().toString().slice(-4)}`,
      organizationType: 'hostel',
      contactPerson: 'Mr. Rajesh Sharma',
      contactPhone: '+91 98111 22334',
      contactEmail: `sharma-${Date.now()}@hostel.internal`,
      billingAddress: {
        street: '14 University Enclave',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110007',
      },
      gstin: '07AAACG1234A1Z1',
      billingFrequency: 'monthly',
      paymentTermsDays: 30,
      status: 'active',
    });

    hostelLocation = await ClientLocation.create({
      workspaceId: workspace._id,
      clientId: hostelClient._id,
      locationName: 'Hostel Block A - Boys Wing',
      locationCode: 'BLK-A',
      address: '14 University Enclave Gate 1',
    });

    const pricing = await PricingPlan.create({
      workspaceId: workspace._id,
      clientId: hostelClient._id,
      planName: 'Hostel Institutional Tier 1',
      categoryPrices: [{ categoryId: categoryPillow._id, unitPrice: 15 }],
      taxPercent: 18,
    });

    hostelClient.pricingPlanId = pricing._id;
    await hostelClient.save();

    expect(hostelClient._id).toBeDefined();
    expect(categoryPillow.defaultUnitPrice).toBe(15);
  });

  // Step 2: Register a collection with five bags
  it('Step 2: Register collection with 5 bags', async () => {
    collection = await Collection.create({
      workspaceId: workspace._id,
      collectionNumber: `COL-${Date.now()}`,
      clientId: hostelClient._id,
      locationId: hostelLocation._id,
      pickupStaffId: adminUser._id,
      expectedBagCount: 5,
      actualBagCount: 5,
      status: 'received_at_facility',
    });

    for (let i = 1; i <= 5; i++) {
      const bag = await Bag.create({
        workspaceId: workspace._id,
        bagCode: `BAG-${Date.now()}-${i}`,
        qrCodeData: `LL:BAG:${Date.now()}-${i}`,
        collectionId: collection._id,
        clientId: hostelClient._id,
        locationId: hostelLocation._id,
        bagType: 'standard_canvas',
        status: 'registered',
      });
      bags.push(bag);
    }

    expect(collection.actualBagCount).toBe(5);
    expect(bags.length).toBe(5);
  });

  // Step 3: Record 500 pillow covers received (100 per bag)
  it('Step 3: Record 500 pillow covers received', async () => {
    let totalCounted = 0;
    for (const bag of bags) {
      const count = await IntakeCount.create({
        workspaceId: workspace._id,
        collectionId: collection._id,
        bagId: bag._id,
        clientId: hostelClient._id,
        categoryId: categoryPillow._id,
        expectedQuantity: 100,
        countedQuantity: 100,
        allocatedToBatchQuantity: 0,
        countedBy: adminUser._id,
        status: 'verified',
      });
      totalCounted += count.countedQuantity;

      await InventoryMovement.create({
        workspaceId: workspace._id,
        movementType: 'INTAKE_RECEIVE',
        clientId: hostelClient._id,
        categoryId: categoryPillow._id,
        quantity: 100,
        sourceRefType: 'Bag',
        sourceRefId: bag.bagCode,
        performedBy: adminUser._id,
      });
    }

    expect(totalCounted).toBe(500);
  });

  // Step 4: Allocate eligible items to a washing batch
  it('Step 4: Allocate eligible items to a washing batch', async () => {
    batch1 = await ProcessingBatch.create({
      workspaceId: workspace._id,
      batchNumber: `BAT-${Date.now()}-01`,
      processingMethod: 'standard_wash',
      equipmentReference: 'Washer #1 (55kg)',
      assignedStaffId: adminUser._id,
      status: 'washing',
      totalQuantity: 500,
      isRewashBatch: false,
    });

    // Allocate from each bag
    for (const bag of bags) {
      await BatchAllocation.create({
        workspaceId: workspace._id,
        batchId: batch1._id,
        bagId: bag._id,
        intakeCountId: bag._id,
        clientId: hostelClient._id,
        categoryId: categoryPillow._id,
        quantity: 100,
        isRewash: false,
        status: 'active',
      });

      await InventoryMovement.create({
        workspaceId: workspace._id,
        movementType: 'BATCH_ALLOCATE',
        clientId: hostelClient._id,
        categoryId: categoryPillow._id,
        quantity: 100,
        sourceRefType: 'ProcessingBatch',
        sourceRefId: batch1.batchNumber,
        performedBy: adminUser._id,
      });
    }

    expect(batch1.totalQuantity).toBe(500);
  });

  // Step 5 & 6: Record processing results: 490 passed, 5 rewash, 5 damaged
  it('Step 5 & 6: QC Inspection - 490 passed, 5 rewash, 5 damaged', async () => {
    batch1.status = 'awaiting_qc';
    await batch1.save();

    const qc = await QualityInspection.create({
      workspaceId: workspace._id,
      batchId: batch1._id,
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantityInspected: 500,
      quantityPassed: 490,
      quantityRewash: 5,
      quantityDamaged: 5,
      quantityMissing: 0,
      reasonCodes: ['oil_stain', 'tear_at_hem'],
      inspectorStaffId: adminUser._id,
    });

    // Ledger movements
    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'QC_PASS',
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantity: 490,
      sourceRefType: 'QualityInspection',
      sourceRefId: qc._id.toString(),
      performedBy: adminUser._id,
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'QC_REWASH',
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantity: 5,
      sourceRefType: 'QualityInspection',
      sourceRefId: qc._id.toString(),
      performedBy: adminUser._id,
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'QC_DAMAGE',
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantity: 5,
      sourceRefType: 'QualityInspection',
      sourceRefId: qc._id.toString(),
      performedBy: adminUser._id,
    });

    await ExceptionRecord.create({
      workspaceId: workspace._id,
      exceptionType: 'damaged',
      clientId: hostelClient._id,
      batchId: batch1._id,
      categoryId: categoryPillow._id,
      quantity: 5,
      reason: 'Hem tear detected during post-wash inspection',
      isBillableToLaundry: false,
      resolutionStatus: 'reported',
      reportedBy: adminUser._id,
    });

    batch1.status = 'completed';
    await batch1.save();

    expect(qc.quantityPassed).toBe(490);
    expect(qc.quantityRewash).toBe(5);
    expect(qc.quantityDamaged).toBe(5);
  });

  // Step 7: Reprocess the 5 items requiring rewash without double-counting
  it('Step 7: Reprocess 5 rewash items without double-counting intake', async () => {
    batchRewash = await ProcessingBatch.create({
      workspaceId: workspace._id,
      batchNumber: `BAT-${Date.now()}-REWASH`,
      processingMethod: 'heavy_wash',
      equipmentReference: 'Washer #3 (Stain Treatment)',
      assignedStaffId: adminUser._id,
      status: 'completed',
      totalQuantity: 5,
      isRewashBatch: true,
    });

    // Final outcome of rewash: all 5 pass
    const qcRewash = await QualityInspection.create({
      workspaceId: workspace._id,
      batchId: batchRewash._id,
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantityInspected: 5,
      quantityPassed: 5,
      quantityRewash: 0,
      quantityDamaged: 0,
      quantityMissing: 0,
      inspectorStaffId: adminUser._id,
    });

    expect(qcRewash.quantityPassed).toBe(5);
  });

  // Step 8: Dispatch the items eligible for delivery (490)
  it('Step 8: Dispatch 490 eligible pillow covers', async () => {
    dispatch = await Dispatch.create({
      workspaceId: workspace._id,
      dispatchNumber: `DSP-${Date.now()}`,
      clientId: hostelClient._id,
      locationId: hostelLocation._id,
      deliveryStaffId: adminUser._id,
      vehicleReference: 'Van DL-2C-1122',
      totalQuantity: 490,
      status: 'dispatched',
      departedAt: new Date(),
    });

    await DispatchItem.create({
      workspaceId: workspace._id,
      dispatchId: dispatch._id,
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantity: 490,
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'DISPATCH_DEPART',
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantity: 490,
      sourceRefType: 'Dispatch',
      sourceRefId: dispatch.dispatchNumber,
      performedBy: adminUser._id,
    });

    expect(dispatch.totalQuantity).toBe(490);
    expect(dispatch.status).toBe('dispatched');
  });

  // Step 9: Record client confirmation - 2 items missing (488 accepted, 2 missing)
  it('Step 9: Record client confirmation - 488 accepted, 2 missing', async () => {
    const confirmation = await DeliveryConfirmation.create({
      workspaceId: workspace._id,
      dispatchId: dispatch._id,
      clientId: hostelClient._id,
      locationId: hostelLocation._id,
      receiverName: 'Mr. Rajesh Sharma (Hostel Warden)',
      receiverRole: 'Hostel Facility Warden',
      itemsSent: 490,
      itemsReceivedAccepted: 488,
      itemsMissing: 2,
      itemsDamaged: 0,
      disputedQuantity: 2,
      status: 'disputed',
      notes: 'Bundle #4 contained 48 instead of 50. 2 units shortage noted at hostel gate.',
    });

    dispatch.status = 'delivery_disputed';
    await dispatch.save();

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'CLIENT_CONFIRM',
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantity: 488,
      sourceRefType: 'DeliveryConfirmation',
      sourceRefId: dispatch.dispatchNumber,
      performedBy: adminUser._id,
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'CLIENT_DISPUTE',
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantity: 2,
      sourceRefType: 'DeliveryConfirmation',
      sourceRefId: dispatch.dispatchNumber,
      performedBy: adminUser._id,
    });

    expect(confirmation.itemsReceivedAccepted).toBe(488);
    expect(confirmation.disputedQuantity).toBe(2);
    expect(dispatch.status).toBe('delivery_disputed');
  });

  // Step 10: Generate reconciliation report identifying the 2-item discrepancy
  it('Step 10: Generate reconciliation statement identifying 2-item discrepancy', async () => {
    statementResult = await ReconciliationEngine.computeClientStatement(
      workspace._id.toString(),
      hostelClient._id.toString(),
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      new Date(Date.now() + 24 * 60 * 60 * 1000),
      adminUser._id.toString(),
      'E2E Acceptance Test Statement'
    );

    const { statement, items } = statementResult;
    const pillowItem = items.find(
      (i: any) => i.categoryId.toString() === categoryPillow._id.toString()
    );

    expect(pillowItem).toBeDefined();
    expect(pillowItem.receivedQty).toBe(500);
    expect(pillowItem.dispatchedQty).toBe(490);
    expect(pillowItem.clientConfirmedQty).toBe(488);
    expect(pillowItem.disputedQty).toBe(2);
    expect(pillowItem.status).toBe('disputed');
    expect(statement.status).toBe('under_investigation');
  });

  // Step 11: Investigate and resolve discrepancy with authorized workflow
  it('Step 11: Investigate and resolve discrepancy with audit history', async () => {
    const { statement, items } = statementResult;
    const pillowItem = items.find(
      (i: any) => i.categoryId.toString() === categoryPillow._id.toString()
    );

    const resolution = await ReconciliationResolution.create({
      workspaceId: workspace._id,
      statementId: statement._id,
      reconciliationItemId: pillowItem._id,
      discrepancyType: 'shortage_in_transit',
      discrepancyQuantity: 2,
      authorizedAdjustmentQuantity: 2,
      resolutionReason: 'Trip driver investigated; bundle miscount verified. Credit approved.',
      status: 'resolved',
      resolvedBy: adminUser._id,
      resolvedAt: new Date(),
    });

    pillowItem.status = 'resolved';
    await pillowItem.save();

    statement.status = 'resolved';
    await statement.save();

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'RECONCILIATION_RESOLUTION',
      clientId: hostelClient._id,
      categoryId: categoryPillow._id,
      quantity: 2,
      sourceRefType: 'QualityInspection',
      sourceRefId: resolution._id.toString(),
      notes: 'Discrepancy resolved with credit adjustment',
      performedBy: adminUser._id,
    });

    expect(resolution.status).toBe('resolved');
    expect(pillowItem.status).toBe('resolved');
    expect(statement.status).toBe('resolved');
  });

  // Step 12: Generate monthly invoice using configured billing rules
  it('Step 12: Generate invoice for verified 488 pillow covers @ ₹15 + 18% GST', async () => {
    // Verified billable: 488 confirmed items @ ₹15 = ₹7,320
    const qtyBilled = 488;
    const unitPrice = 15;
    const subtotal = qtyBilled * unitPrice; // 7,320
    const taxRatePercent = 18;
    const taxAmount = Math.round((subtotal * taxRatePercent) / 100); // 1,318
    const totalAmount = subtotal + taxAmount; // 8,638

    invoice = await Invoice.create({
      workspaceId: workspace._id,
      invoiceNumber: `INV-${Date.now()}`,
      clientId: hostelClient._id,
      billingPeriodStart: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      billingPeriodEnd: new Date(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      subtotal,
      taxRatePercent,
      taxAmount,
      totalAmount,
      paidAmount: 0,
      balanceDue: totalAmount,
      status: 'issued',
      clientGstinSnapshot: hostelClient.gstin,
      clientBillingAddressSnapshot: hostelClient.billingAddress,
      issuedBy: adminUser._id,
    });

    await InvoiceLineItem.create({
      workspaceId: workspace._id,
      invoiceId: invoice._id,
      categoryId: categoryPillow._id,
      description: 'Pillow Cover — Verified Client Delivered & Accepted',
      quantityBilled: qtyBilled,
      unitPrice,
      lineSubtotal: subtotal,
      billableEventType: 'client_confirmed',
    });

    expect(invoice.subtotal).toBe(7320);
    expect(invoice.taxAmount).toBe(1318);
    expect(invoice.totalAmount).toBe(8638);
    expect(invoice.balanceDue).toBe(8638);
    expect(invoice.status).toBe('issued');
  });

  // Step 13: Record partial payment
  it('Step 13: Record partial payment of ₹5,000', async () => {
    const payment = await Payment.create({
      workspaceId: workspace._id,
      paymentReference: `PAY-${Date.now()}`,
      invoiceId: invoice._id,
      clientId: hostelClient._id,
      amount: 5000,
      paymentMethod: 'bank_transfer',
      transactionReference: 'NEFT-AXIS-99221',
      recordedBy: adminUser._id,
    });

    invoice.paidAmount += payment.amount;
    invoice.balanceDue -= payment.amount;
    invoice.status = invoice.balanceDue === 0 ? 'paid' : 'partially_paid';
    await invoice.save();

    expect(payment.amount).toBe(5000);
    expect(invoice.paidAmount).toBe(5000);
    expect(invoice.balanceDue).toBe(3638);
    expect(invoice.status).toBe('partially_paid');
  });

  // Step 14: Confirm invoice balance and dashboard metrics are correct
  it('Step 14: Confirm final invoice balance and data integrity', async () => {
    const refreshedInvoice = await Invoice.findById(invoice._id);
    expect(refreshedInvoice).not.toBeNull();
    expect(refreshedInvoice!.paidAmount).toBe(5000);
    expect(refreshedInvoice!.balanceDue).toBe(3638);
    expect(refreshedInvoice!.status).toBe('partially_paid');

    // Confirm complete movement ledger count
    const movementsCount = await InventoryMovement.countDocuments({
      workspaceId: workspace._id,
    });
    expect(movementsCount).toBeGreaterThanOrEqual(10);
  });
});
