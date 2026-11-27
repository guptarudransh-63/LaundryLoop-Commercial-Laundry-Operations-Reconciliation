import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { Workspace } from '../models/Workspace.js';
import { User } from '../models/User.js';
import { Client } from '../models/Client.js';
import { ClientLocation } from '../models/ClientLocation.js';
import { ItemCategory } from '../models/ItemCategory.js';
import { PricingPlan } from '../models/PricingPlan.js';
import { Collection } from '../models/Collection.js';
import { Bag } from '../models/Bag.js';
import { IntakeCount } from '../models/IntakeCount.js';
import { ProcessingBatch } from '../models/ProcessingBatch.js';
import { BatchAllocation } from '../models/BatchAllocation.js';
import { QualityInspection } from '../models/QualityInspection.js';
import { ExceptionRecord } from '../models/ExceptionRecord.js';
import { Dispatch } from '../models/Dispatch.js';
import { DispatchItem } from '../models/DispatchItem.js';
import { DeliveryConfirmation } from '../models/DeliveryConfirmation.js';
import { ReconciliationStatement } from '../models/ReconciliationStatement.js';
import { ReconciliationItem } from '../models/ReconciliationItem.js';
import { ReconciliationResolution } from '../models/ReconciliationResolution.js';
import { Invoice } from '../models/Invoice.js';
import { InvoiceLineItem } from '../models/InvoiceLineItem.js';
import { Payment } from '../models/Payment.js';
import { InventoryMovement } from '../models/InventoryMovement.js';

export const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('[Seed] Connected to MongoDB. Clearing existing collections...');

    const daysAgo = (days: number, extraHours = 0) =>
      new Date(Date.now() - days * 24 * 60 * 60 * 1000 + extraHours * 60 * 60 * 1000);

    // Clear previous seed data
    await Promise.all([
      Workspace.deleteMany({}),
      User.deleteMany({}),
      Client.deleteMany({}),
      ClientLocation.deleteMany({}),
      ItemCategory.deleteMany({}),
      PricingPlan.deleteMany({}),
      Collection.deleteMany({}),
      Bag.deleteMany({}),
      IntakeCount.deleteMany({}),
      ProcessingBatch.deleteMany({}),
      BatchAllocation.deleteMany({}),
      QualityInspection.deleteMany({}),
      ExceptionRecord.deleteMany({}),
      Dispatch.deleteMany({}),
      DispatchItem.deleteMany({}),
      DeliveryConfirmation.deleteMany({}),
      ReconciliationStatement.deleteMany({}),
      ReconciliationItem.deleteMany({}),
      ReconciliationResolution.deleteMany({}),
      Invoice.deleteMany({}),
      InvoiceLineItem.deleteMany({}),
      Payment.deleteMany({}),
      InventoryMovement.deleteMany({}),
    ]);

    // 1. Workspace
    const workspace = await Workspace.create({
      name: 'LaundryLoop Central Hub',
      code: 'LL-MAIN',
      address: 'Plot 42, Okhla Industrial Area, New Delhi',
      phone: '+91 11 4000 5500',
      email: 'operations@laundryloop.internal',
      settings: {
        currency: 'INR',
        defaultGstPercent: 18,
        allowPartialDeliveries: true,
        requireClientSignature: true,
      },
    });
    console.log('[Seed] Workspace created:', workspace.code);

    // 2. Categories
    const categoriesData = [
      { code: 'PIL-COV', name: 'Pillow Cover', defaultUnitPrice: 15, unit: 'piece' },
      { code: 'BED-SHT', name: 'Bedsheet (Single/Double)', defaultUnitPrice: 25, unit: 'piece' },
      { code: 'TWL-BTH', name: 'Bath Towel', defaultUnitPrice: 20, unit: 'piece' },
      { code: 'BLK-FLC', name: 'Blanket / Quilt', defaultUnitPrice: 65, unit: 'piece' },
      { code: 'UNI-STF', name: 'Staff Uniform', defaultUnitPrice: 45, unit: 'piece' },
      { code: 'SHR-TRS', name: 'Shirt & Trouser', defaultUnitPrice: 35, unit: 'piece' },
      { code: 'PAT-GWN', name: 'Hospital Patient Gown', defaultUnitPrice: 30, unit: 'piece' },
    ];

    const categories = await ItemCategory.insertMany(
      categoriesData.map((c) => ({ ...c, workspaceId: workspace._id, isActive: true }))
    );
    const catPillow = categories.find((c) => c.code === 'PIL-COV')!;
    const catBedsheet = categories.find((c) => c.code === 'BED-SHT')!;
    const catTowel = categories.find((c) => c.code === 'TWL-BTH')!;
    const catBlanket = categories.find((c) => c.code === 'BLK-FLC')!;
    const catUniform = categories.find((c) => c.code === 'UNI-STF')!;
    const catShirtTrouser = categories.find((c) => c.code === 'SHR-TRS')!;
    const catGown = categories.find((c) => c.code === 'PAT-GWN')!;

    // 3. Clients & Locations
    const clientHostel = await Client.create({
      workspaceId: workspace._id,
      organizationName: 'Grand Ivy Hostel',
      clientCode: 'GIH-01',
      organizationType: 'hostel',
      contactPerson: 'Mr. Rajesh Sharma',
      contactPhone: '+91 98111 22334',
      contactEmail: 'hostel@grandhostel.internal',
      billingAddress: {
        street: '14 University Enclave, North Campus',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110007',
      },
      gstin: '07AAACG1234A1Z1',
      billingFrequency: 'monthly',
      paymentTermsDays: 30,
      status: 'active',
    });

    const hostelLocBlockA = await ClientLocation.create({
      workspaceId: workspace._id,
      clientId: clientHostel._id,
      locationName: 'Hostel Block A - Boys Wing',
      locationCode: 'HST-BLK-A',
      address: '14 University Enclave, Block A Gate',
      contactPerson: 'Warden Sharma',
      contactPhone: '+91 98111 22334',
    });

    const hostelLocBlockB = await ClientLocation.create({
      workspaceId: workspace._id,
      clientId: clientHostel._id,
      locationName: 'Hostel Block B - Girls Wing',
      locationCode: 'HST-BLK-B',
      address: '14 University Enclave, Block B Gate',
      contactPerson: 'Warden Meenakshi',
      contactPhone: '+91 98111 55667',
    });

    const clientHotel = await Client.create({
      workspaceId: workspace._id,
      organizationName: 'Cityview Luxury Hotel',
      clientCode: 'CVH-02',
      organizationType: 'hotel',
      contactPerson: 'Ms. Sunita Kapoor',
      contactPhone: '+91 98222 33445',
      contactEmail: 'housekeeping@cityviewhotel.internal',
      billingAddress: {
        street: '88 Aerocity Commercial Hub',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110037',
      },
      gstin: '07BBBCG2345B1Z2',
      billingFrequency: 'monthly',
      paymentTermsDays: 15,
      status: 'active',
    });

    const hotelLocMain = await ClientLocation.create({
      workspaceId: workspace._id,
      clientId: clientHotel._id,
      locationName: 'Main Hotel Property & Linen Room',
      locationCode: 'CVH-MAIN',
      address: '88 Aerocity Commercial Hub, Floor B1',
      contactPerson: 'Sunita Kapoor',
      contactPhone: '+91 98222 33445',
    });

    await ClientLocation.create({
      workspaceId: workspace._id,
      clientId: clientHotel._id,
      locationName: 'Spa & Poolside Linen Room',
      locationCode: 'CVH-SPA',
      address: '88 Aerocity Commercial Hub, Pool Deck',
      contactPerson: 'Karan Malhotra',
      contactPhone: '+91 98222 33499',
    });

    const clientHospital = await Client.create({
      workspaceId: workspace._id,
      organizationName: 'Metro General Hospital',
      clientCode: 'MGH-03',
      organizationType: 'hospital',
      contactPerson: 'Dr. Arvind Nair',
      contactPhone: '+91 98333 44556',
      contactEmail: 'linen@metrohospital.internal',
      billingAddress: {
        street: '210 Ring Road Medical Enclave',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110029',
      },
      gstin: '07CCCMH3456C1Z3',
      billingFrequency: 'weekly',
      paymentTermsDays: 30,
      serviceNotes: 'Requires 80C thermal sanitization & bio-barrier bagging.',
      status: 'active',
    });

    const hospitalLocIcu = await ClientLocation.create({
      workspaceId: workspace._id,
      clientId: clientHospital._id,
      locationName: 'ICU & Surgical Wing',
      locationCode: 'MGH-ICU',
      address: '210 Ring Road, Wing B Basement',
      contactPerson: 'Nurse Priya Menon',
      contactPhone: '+91 98333 44557',
    });

    const hospitalLocGeneral = await ClientLocation.create({
      workspaceId: workspace._id,
      clientId: clientHospital._id,
      locationName: 'General Ward Linen Depot',
      locationCode: 'MGH-GEN',
      address: '210 Ring Road, Annex Gate 2',
      contactPerson: 'Suresh Pillai',
      contactPhone: '+91 98333 44558',
    });

    const clientCollege = await Client.create({
      workspaceId: workspace._id,
      organizationName: "St. Xavier's University College",
      clientCode: 'SXU-04',
      organizationType: 'college',
      contactPerson: 'Prof. Ritu Deshmukh',
      contactPhone: '+91 98444 55667',
      contactEmail: 'facilities@sxucollege.internal',
      billingAddress: {
        street: '5 Institutional Area, South Campus',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110021',
      },
      gstin: '07DDDSX4567D1Z4',
      billingFrequency: 'monthly',
      paymentTermsDays: 30,
      status: 'active',
    });

    const collegeLocDining = await ClientLocation.create({
      workspaceId: workspace._id,
      clientId: clientCollege._id,
      locationName: 'North Campus Dining & Guest House',
      locationCode: 'SXU-DIN',
      address: '5 Institutional Area, Guest House Block',
      contactPerson: 'Ritu Deshmukh',
      contactPhone: '+91 98444 55667',
    });

    // 3b. Pricing Plans
    await PricingPlan.create({
      workspaceId: workspace._id,
      clientId: null,
      planName: 'Standard Institutional Rate Card (Default)',
      categoryPrices: categories.map((c) => ({ categoryId: c._id, unitPrice: c.defaultUnitPrice })),
      fixedMonthlyFee: 0,
      minMonthlyBilling: 2500,
      taxPercent: 18,
      effectiveFrom: daysAgo(60),
      isActive: true,
    });

    const hotelPlan = await PricingPlan.create({
      workspaceId: workspace._id,
      clientId: clientHotel._id,
      planName: 'Cityview Luxury Hotel Express Linen Plan',
      categoryPrices: [
        { categoryId: catPillow._id, unitPrice: 15 },
        { categoryId: catBedsheet._id, unitPrice: 25 },
        { categoryId: catTowel._id, unitPrice: 20 },
        { categoryId: catBlanket._id, unitPrice: 70 },
        { categoryId: catUniform._id, unitPrice: 45 },
      ],
      fixedMonthlyFee: 0,
      minMonthlyBilling: 10000,
      taxPercent: 18,
      effectiveFrom: daysAgo(45),
      isActive: true,
    });
    clientHotel.pricingPlanId = hotelPlan._id as any;
    await clientHotel.save();

    const hospitalPlan = await PricingPlan.create({
      workspaceId: workspace._id,
      clientId: clientHospital._id,
      planName: 'Metro Hospital Thermal Sanitization Plan',
      categoryPrices: [
        { categoryId: catGown._id, unitPrice: 30 },
        { categoryId: catUniform._id, unitPrice: 45 },
        { categoryId: catBedsheet._id, unitPrice: 28 },
        { categoryId: catTowel._id, unitPrice: 22 },
      ],
      fixedMonthlyFee: 0,
      minMonthlyBilling: 15000,
      taxPercent: 18,
      effectiveFrom: daysAgo(45),
      isActive: true,
    });
    clientHospital.pricingPlanId = hospitalPlan._id as any;
    await clientHospital.save();

    // 4. Users (All 8 Roles)
    const usersData = [
      { name: 'Aditya Gupta', email: 'admin@laundryloop.internal', role: 'admin' },
      { name: 'Vikram Mehta', email: 'manager@laundryloop.internal', role: 'manager' },
      { name: 'Ramesh Kumar', email: 'intake@laundryloop.internal', role: 'intake' },
      { name: 'Sanjay Yadav', email: 'processing@laundryloop.internal', role: 'processing' },
      { name: 'Pooja Verma', email: 'qc@laundryloop.internal', role: 'qc' },
      { name: 'Dinesh Rawat', email: 'dispatch@laundryloop.internal', role: 'dispatch' },
      { name: 'Anita Iyer', email: 'accounts@laundryloop.internal', role: 'accounts' },
      {
        name: 'Rajesh Sharma (Hostel Warden)',
        email: 'hostel@grandhostel.internal',
        role: 'client',
        clientId: clientHostel._id,
      },
    ];

    const users: any[] = [];
    for (const u of usersData) {
      const user = new User({
        ...u,
        workspaceId: workspace._id,
        passwordHash: 'password123', // hashed by pre-save
        phone: '+91 98000 00000',
        isActive: true,
      });
      await user.save();
      users.push(user);
    }
    console.log('[Seed] 8 Role Users seeded (password: password123)');

    const adminUser = users.find((u) => u.role === 'admin')!;
    const intakeUser = users.find((u) => u.role === 'intake')!;
    const processingUser = users.find((u) => u.role === 'processing')!;
    const qcUser = users.find((u) => u.role === 'qc')!;
    const dispatchUser = users.find((u) => u.role === 'dispatch')!;
    const accountsUser = users.find((u) => u.role === 'accounts')!;

    // 5. Grand Ivy Hostel Lifecycle: 500 Pillow Covers Scenario
    // Step A: Collection & 5 Bags
    const collection = await Collection.create({
      workspaceId: workspace._id,
      collectionNumber: 'COL-2026-0001',
      clientId: clientHostel._id,
      locationId: hostelLocBlockA._id,
      collectionDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      pickupStaffId: intakeUser._id,
      vehicleReference: 'Van DL-1A-9876',
      expectedBagCount: 5,
      actualBagCount: 5,
      notes: 'Weekly hostel pillow cover intake from Block A',
      status: 'completed',
    });

    const bags: any[] = [];
    for (let i = 1; i <= 5; i++) {
      const bag = await Bag.create({
        workspaceId: workspace._id,
        bagCode: `BAG-${String(i).padStart(5, '0')}`,
        qrCodeData: `LL:BAG:BAG-${String(i).padStart(5, '0')}`,
        collectionId: collection._id,
        clientId: clientHostel._id,
        locationId: hostelLocBlockA._id,
        bagType: 'standard_canvas',
        sealTagNumber: `SEAL-${100 + i}`,
        status: 'completed',
        intakeTimestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      });
      bags.push(bag);

      // IntakeCount: 100 per bag = 500 total
      const intakeCount = await IntakeCount.create({
        workspaceId: workspace._id,
        collectionId: collection._id,
        bagId: bag._id,
        clientId: clientHostel._id,
        categoryId: catPillow._id,
        expectedQuantity: 100,
        countedQuantity: 100,
        allocatedToBatchQuantity: 100,
        countedBy: intakeUser._id,
        countTimestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        countMethod: 'manual',
        status: 'verified',
        hasDiscrepancy: false,
      });

      await InventoryMovement.create({
        workspaceId: workspace._id,
        movementType: 'INTAKE_RECEIVE',
        clientId: clientHostel._id,
        locationId: hostelLocBlockA._id,
        categoryId: catPillow._id,
        quantity: 100,
        sourceRefType: 'Bag',
        sourceRefId: bag.bagCode,
        performedBy: intakeUser._id,
      });
    }

    // Step B: Wash Batch (500 items)
    const batch1 = await ProcessingBatch.create({
      workspaceId: workspace._id,
      batchNumber: 'BAT-2026-0001',
      processingMethod: 'standard_wash',
      equipmentReference: 'Commercial Washer #1 (55kg)',
      assignedStaffId: processingUser._id,
      status: 'completed',
      totalQuantity: 500,
      isRewashBatch: false,
      startTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      completionTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 45 * 60 * 1000),
      notes: 'Initial standard 60C thermal wash cycle',
    });

    for (const bag of bags) {
      await BatchAllocation.create({
        workspaceId: workspace._id,
        batchId: batch1._id,
        bagId: bag._id,
        intakeCountId: bag._id,
        clientId: clientHostel._id,
        categoryId: catPillow._id,
        quantity: 100,
        isRewash: false,
        status: 'completed',
      });
    }

    // Step C: QC Inspection (490 Passed, 5 Rewash, 5 Damaged)
    const qc1 = await QualityInspection.create({
      workspaceId: workspace._id,
      batchId: batch1._id,
      clientId: clientHostel._id,
      categoryId: catPillow._id,
      quantityInspected: 500,
      quantityPassed: 490,
      quantityRewash: 5,
      quantityDamaged: 5,
      quantityMissing: 0,
      reasonCodes: ['oil_stain', 'hem_torn'],
      inspectorStaffId: qcUser._id,
      inspectionTimestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
      notes: '490 passed clean; 5 require stain rewash; 5 damaged at hem fabric',
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'QC_PASS',
      clientId: clientHostel._id,
      categoryId: catPillow._id,
      quantity: 490,
      sourceRefType: 'QualityInspection',
      sourceRefId: qc1._id.toString(),
      performedBy: qcUser._id,
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'QC_REWASH',
      clientId: clientHostel._id,
      categoryId: catPillow._id,
      quantity: 5,
      sourceRefType: 'QualityInspection',
      sourceRefId: qc1._id.toString(),
      performedBy: qcUser._id,
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'QC_DAMAGE',
      clientId: clientHostel._id,
      categoryId: catPillow._id,
      quantity: 5,
      sourceRefType: 'QualityInspection',
      sourceRefId: qc1._id.toString(),
      performedBy: qcUser._id,
    });

    await ExceptionRecord.create({
      workspaceId: workspace._id,
      exceptionType: 'damaged',
      clientId: clientHostel._id,
      batchId: batch1._id,
      categoryId: catPillow._id,
      quantity: 5,
      reason: 'Hem tear detected during post-wash inspection',
      isBillableToLaundry: false,
      resolutionStatus: 'reported',
      reportedBy: qcUser._id,
    });

    // Step D: Dispatch (490 Pillow Covers dispatched)
    const dispatch = await Dispatch.create({
      workspaceId: workspace._id,
      dispatchNumber: 'DSP-2026-0001',
      clientId: clientHostel._id,
      locationId: hostelLocBlockA._id,
      dispatchDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      deliveryStaffId: dispatchUser._id,
      vehicleReference: 'Van DL-2C-1122',
      totalQuantity: 490,
      status: 'delivery_disputed',
      deliveryNotes: 'Dispatched 490 passed pillow covers in bundles of 50',
      departedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      deliveredAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
    });

    await DispatchItem.create({
      workspaceId: workspace._id,
      dispatchId: dispatch._id,
      clientId: clientHostel._id,
      categoryId: catPillow._id,
      quantity: 490,
    });

    // Step E: Client Confirmation (Client confirms 488, 2 Missing!)
    const confirmation = await DeliveryConfirmation.create({
      workspaceId: workspace._id,
      dispatchId: dispatch._id,
      clientId: clientHostel._id,
      locationId: hostelLocBlockA._id,
      receiverName: 'Mr. Rajesh Sharma (Hostel Warden)',
      receiverRole: 'Hostel Facility Warden',
      confirmationTimestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
      itemsSent: 490,
      itemsReceivedAccepted: 488,
      itemsMissing: 2,
      itemsDamaged: 0,
      disputedQuantity: 2,
      status: 'disputed',
      notes: 'Received 488 units. Bundle #4 contained 48 instead of 50. 2 units shortage recorded.',
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'CLIENT_CONFIRM',
      clientId: clientHostel._id,
      categoryId: catPillow._id,
      quantity: 488,
      sourceRefType: 'DeliveryConfirmation',
      sourceRefId: dispatch.dispatchNumber,
      performedBy: adminUser._id,
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'CLIENT_DISPUTE',
      clientId: clientHostel._id,
      categoryId: catPillow._id,
      quantity: 2,
      sourceRefType: 'DeliveryConfirmation',
      sourceRefId: dispatch.dispatchNumber,
      performedBy: adminUser._id,
    });

    // Step F: Reconciliation Statement & Investigation
    const statement = await ReconciliationStatement.create({
      workspaceId: workspace._id,
      statementNumber: 'REC-2026-0001',
      clientId: clientHostel._id,
      periodStart: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      periodEnd: new Date(),
      summaryTotals: {
        received: 500,
        processing: 500,
        passed: 490,
        rewash: 5,
        damaged: 5,
        missing: 0,
        dispatched: 490,
        confirmed: 488,
        inTransit: 0,
        disputed: 2,
        unresolvedVariance: 2,
      },
      status: 'under_investigation',
      generatedBy: accountsUser._id,
      notes: 'Prompt scenario: 500 received, 490 passed, 5 rewash, 5 damaged, 490 dispatched, 488 confirmed, 2 missing',
    });

    const recItem = await ReconciliationItem.create({
      workspaceId: workspace._id,
      statementId: statement._id,
      categoryId: catPillow._id,
      receivedQty: 500,
      allocatedProcessingQty: 500,
      passedQty: 490,
      rewashQty: 5,
      damagedQty: 5,
      eligibleDispatchQty: 0,
      dispatchedQty: 490,
      clientConfirmedQty: 488,
      inTransitQty: 0,
      disputedQty: 2,
      mismatchQty: 0,
      status: 'disputed',
    });

    // Step G: Invoice Generation (488 confirmed @ ₹15 = ₹7,320 + 18% GST ₹1,318 = ₹8,638)
    const invoice = await Invoice.create({
      workspaceId: workspace._id,
      invoiceNumber: 'INV-2026-0001',
      clientId: clientHostel._id,
      billingPeriodStart: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      billingPeriodEnd: new Date(),
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      subtotal: 7320,
      taxRatePercent: 18,
      taxAmount: 1318,
      adjustmentsAmount: 0,
      totalAmount: 8638,
      paidAmount: 5000,
      balanceDue: 3638,
      status: 'partially_paid',
      paymentTermsDays: 30,
      clientGstinSnapshot: '07AAACG1234A1Z1',
      clientBillingAddressSnapshot: {
        street: '14 University Enclave, North Campus',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110007',
      },
      notes: 'Billed on 488 verified client-confirmed items; uninvestigated missing items excluded from invoice.',
      issuedBy: accountsUser._id,
    });

    await InvoiceLineItem.create({
      workspaceId: workspace._id,
      invoiceId: invoice._id,
      categoryId: catPillow._id,
      description: 'Pillow Cover — Verified Client Delivered & Accepted',
      quantityBilled: 488,
      unitPrice: 15,
      lineSubtotal: 7320,
      billableEventType: 'client_confirmed',
    });

    // Step H: Partial Payment (₹5,000 paid, ₹3,638 remaining balance)
    await Payment.create({
      workspaceId: workspace._id,
      paymentReference: 'PAY-2026-0001',
      invoiceId: invoice._id,
      clientId: clientHostel._id,
      amount: 5000,
      paymentDate: new Date(),
      paymentMethod: 'bank_transfer',
      transactionReference: 'NEFT-AXIS-882391',
      notes: 'Hostel finance partial payment on account',
      recordedBy: accountsUser._id,
    });

    // =========================================================================
    // 6. Scenario 2: Cityview Luxury Hotel (Rewash Loop -> Delivered -> Paid)
    // =========================================================================
    const hotelCollection = await Collection.create({
      workspaceId: workspace._id,
      collectionNumber: 'COL-2026-0002',
      clientId: clientHotel._id,
      locationId: hotelLocMain._id,
      collectionDate: daysAgo(5),
      pickupStaffId: intakeUser._id,
      vehicleReference: 'Van DL-1A-9876',
      expectedBagCount: 3,
      actualBagCount: 3,
      notes: 'Daily luxury suite bedsheet and bath towel turnaround',
      status: 'completed',
    });

    const hotelSpecs = [
      { code: 'BAG-00006', seal: 'SEAL-201', cat: catBedsheet, qty: 240, type: 'standard_canvas' },
      { code: 'BAG-00007', seal: 'SEAL-202', cat: catTowel, qty: 150, type: 'standard_canvas' },
      { code: 'BAG-00008', seal: 'SEAL-203', cat: catTowel, qty: 150, type: 'standard_canvas' },
    ];
    const hotelBags: { bag: any; intakeCount: any; cat: any; qty: number }[] = [];

    for (const spec of hotelSpecs) {
      const bag = await Bag.create({
        workspaceId: workspace._id,
        bagCode: spec.code,
        qrCodeData: `LL:BAG:${spec.code}`,
        collectionId: hotelCollection._id,
        clientId: clientHotel._id,
        locationId: hotelLocMain._id,
        bagType: spec.type,
        sealTagNumber: spec.seal,
        status: 'completed',
        intakeTimestamp: daysAgo(5),
      });
      const intakeCount = await IntakeCount.create({
        workspaceId: workspace._id,
        collectionId: hotelCollection._id,
        bagId: bag._id,
        clientId: clientHotel._id,
        categoryId: spec.cat._id,
        expectedQuantity: spec.qty,
        countedQuantity: spec.qty,
        allocatedToBatchQuantity: spec.qty,
        countedBy: intakeUser._id,
        countTimestamp: daysAgo(5, 1),
        countMethod: 'barcode',
        status: 'verified',
        hasDiscrepancy: false,
      });
      await InventoryMovement.create({
        workspaceId: workspace._id,
        movementType: 'INTAKE_RECEIVE',
        clientId: clientHotel._id,
        locationId: hotelLocMain._id,
        categoryId: spec.cat._id,
        quantity: spec.qty,
        sourceRefType: 'Bag',
        sourceRefId: bag.bagCode,
        performedBy: intakeUser._id,
      });
      hotelBags.push({ bag, intakeCount, cat: spec.cat, qty: spec.qty });
    }

    const hotelBatch = await ProcessingBatch.create({
      workspaceId: workspace._id,
      batchNumber: 'BAT-2026-0002',
      processingMethod: 'heavy_wash',
      equipmentReference: 'Commercial Washer #2 (75kg)',
      assignedStaffId: processingUser._id,
      status: 'completed',
      totalQuantity: 540,
      isRewashBatch: false,
      startTime: daysAgo(4),
      completionTime: daysAgo(4, 1),
      notes: 'Hotel bright-white enzyme wash & steam press',
    });

    for (const item of hotelBags) {
      await BatchAllocation.create({
        workspaceId: workspace._id,
        batchId: hotelBatch._id,
        bagId: item.bag._id,
        intakeCountId: item.intakeCount._id,
        clientId: clientHotel._id,
        categoryId: item.cat._id,
        quantity: item.qty,
        isRewash: false,
        status: 'completed',
      });
    }

    const hotelQcSheets = await QualityInspection.create({
      workspaceId: workspace._id,
      batchId: hotelBatch._id,
      clientId: clientHotel._id,
      categoryId: catBedsheet._id,
      quantityInspected: 240,
      quantityPassed: 240,
      quantityRewash: 0,
      quantityDamaged: 0,
      quantityMissing: 0,
      reasonCodes: [],
      inspectorStaffId: qcUser._id,
      inspectionTimestamp: daysAgo(4, 2),
      notes: 'All 240 bedsheets crisp and spot-free',
    });

    const hotelQcTowels = await QualityInspection.create({
      workspaceId: workspace._id,
      batchId: hotelBatch._id,
      clientId: clientHotel._id,
      categoryId: catTowel._id,
      quantityInspected: 300,
      quantityPassed: 295,
      quantityRewash: 5,
      quantityDamaged: 0,
      quantityMissing: 0,
      reasonCodes: ['makeup_stain'],
      inspectorStaffId: qcUser._id,
      inspectionTimestamp: daysAgo(4, 2),
      notes: '295 towels passed; 5 sent for stain spot-rewash',
    });

    // Rewash batch for the 5 towels (non-duplicating)
    const hotelRewashBatch = await ProcessingBatch.create({
      workspaceId: workspace._id,
      batchNumber: 'BAT-2026-0003',
      processingMethod: 'heavy_wash',
      equipmentReference: 'Spot Treatment Washer #4 (20kg)',
      assignedStaffId: processingUser._id,
      status: 'completed',
      totalQuantity: 5,
      isRewashBatch: true,
      startTime: daysAgo(4, 3),
      completionTime: daysAgo(4, 4),
      notes: 'Rewash cycle for 5 makeup-stained bath towels',
    });

    await BatchAllocation.create({
      workspaceId: workspace._id,
      batchId: hotelRewashBatch._id,
      bagId: hotelBags[1].bag._id,
      intakeCountId: hotelBags[1].intakeCount._id,
      clientId: clientHotel._id,
      categoryId: catTowel._id,
      quantity: 5,
      isRewash: true,
      status: 'completed',
    });

    const hotelQcRewash = await QualityInspection.create({
      workspaceId: workspace._id,
      batchId: hotelRewashBatch._id,
      clientId: clientHotel._id,
      categoryId: catTowel._id,
      quantityInspected: 5,
      quantityPassed: 5,
      quantityRewash: 0,
      quantityDamaged: 0,
      quantityMissing: 0,
      reasonCodes: [],
      inspectorStaffId: qcUser._id,
      inspectionTimestamp: daysAgo(4, 5),
      notes: 'All 5 rewashed towels passed final inspection',
    });

    await InventoryMovement.insertMany([
      {
        workspaceId: workspace._id,
        movementType: 'QC_PASS',
        clientId: clientHotel._id,
        categoryId: catBedsheet._id,
        quantity: 240,
        sourceRefType: 'QualityInspection',
        sourceRefId: hotelQcSheets._id.toString(),
        performedBy: qcUser._id,
      },
      {
        workspaceId: workspace._id,
        movementType: 'QC_PASS',
        clientId: clientHotel._id,
        categoryId: catTowel._id,
        quantity: 295,
        sourceRefType: 'QualityInspection',
        sourceRefId: hotelQcTowels._id.toString(),
        performedBy: qcUser._id,
      },
      {
        workspaceId: workspace._id,
        movementType: 'QC_REWASH',
        clientId: clientHotel._id,
        categoryId: catTowel._id,
        quantity: 5,
        sourceRefType: 'QualityInspection',
        sourceRefId: hotelQcTowels._id.toString(),
        performedBy: qcUser._id,
      },
      {
        workspaceId: workspace._id,
        movementType: 'QC_PASS',
        clientId: clientHotel._id,
        categoryId: catTowel._id,
        quantity: 5,
        sourceRefType: 'QualityInspection',
        sourceRefId: hotelQcRewash._id.toString(),
        performedBy: qcUser._id,
      },
    ]);

    const hotelDispatch = await Dispatch.create({
      workspaceId: workspace._id,
      dispatchNumber: 'DSP-2026-0002',
      clientId: clientHotel._id,
      locationId: hotelLocMain._id,
      dispatchDate: daysAgo(3),
      deliveryStaffId: dispatchUser._id,
      vehicleReference: 'Van DL-4S-3344',
      totalQuantity: 540,
      status: 'delivered',
      deliveryNotes: 'Delivered wrapped carts to Aerocity linen room',
      departedAt: daysAgo(3),
      deliveredAt: daysAgo(3, 2),
    });

    await DispatchItem.insertMany([
      {
        workspaceId: workspace._id,
        dispatchId: hotelDispatch._id,
        clientId: clientHotel._id,
        categoryId: catBedsheet._id,
        quantity: 240,
      },
      {
        workspaceId: workspace._id,
        dispatchId: hotelDispatch._id,
        clientId: clientHotel._id,
        categoryId: catTowel._id,
        quantity: 300,
      },
    ]);

    await DeliveryConfirmation.create({
      workspaceId: workspace._id,
      dispatchId: hotelDispatch._id,
      clientId: clientHotel._id,
      locationId: hotelLocMain._id,
      receiverName: 'Ms. Sunita Kapoor',
      receiverRole: 'Executive Housekeeper',
      confirmationTimestamp: daysAgo(3, 2),
      itemsSent: 540,
      itemsReceivedAccepted: 540,
      itemsMissing: 0,
      itemsDamaged: 0,
      disputedQuantity: 0,
      status: 'fully_accepted',
      notes: 'All 240 bedsheets and 300 towels counted and signed off.',
    });

    await InventoryMovement.insertMany([
      {
        workspaceId: workspace._id,
        movementType: 'CLIENT_CONFIRM',
        clientId: clientHotel._id,
        categoryId: catBedsheet._id,
        quantity: 240,
        sourceRefType: 'DeliveryConfirmation',
        sourceRefId: hotelDispatch.dispatchNumber,
        performedBy: adminUser._id,
      },
      {
        workspaceId: workspace._id,
        movementType: 'CLIENT_CONFIRM',
        clientId: clientHotel._id,
        categoryId: catTowel._id,
        quantity: 300,
        sourceRefType: 'DeliveryConfirmation',
        sourceRefId: hotelDispatch.dispatchNumber,
        performedBy: adminUser._id,
      },
    ]);

    const hotelStatement = await ReconciliationStatement.create({
      workspaceId: workspace._id,
      statementNumber: 'REC-2026-0002',
      clientId: clientHotel._id,
      periodStart: daysAgo(30),
      periodEnd: new Date(),
      summaryTotals: {
        received: 540,
        processing: 540,
        passed: 540,
        rewash: 5,
        damaged: 0,
        missing: 0,
        dispatched: 540,
        confirmed: 540,
        inTransit: 0,
        disputed: 0,
        unresolvedVariance: 0,
      },
      status: 'resolved',
      generatedBy: accountsUser._id,
      notes: 'Zero discrepancy — 540 received, 5 rewashed cleanly, 540 confirmed delivered.',
    });

    await ReconciliationItem.insertMany([
      {
        workspaceId: workspace._id,
        statementId: hotelStatement._id,
        categoryId: catBedsheet._id,
        receivedQty: 240,
        allocatedProcessingQty: 240,
        passedQty: 240,
        rewashQty: 0,
        damagedQty: 0,
        eligibleDispatchQty: 0,
        dispatchedQty: 240,
        clientConfirmedQty: 240,
        inTransitQty: 0,
        disputedQty: 0,
        mismatchQty: 0,
        status: 'matched',
      },
      {
        workspaceId: workspace._id,
        statementId: hotelStatement._id,
        categoryId: catTowel._id,
        receivedQty: 300,
        allocatedProcessingQty: 300,
        passedQty: 300,
        rewashQty: 5,
        damagedQty: 0,
        eligibleDispatchQty: 0,
        dispatchedQty: 300,
        clientConfirmedQty: 300,
        inTransitQty: 0,
        disputedQty: 0,
        mismatchQty: 0,
        status: 'matched',
      },
    ]);

    const hotelInvoice = await Invoice.create({
      workspaceId: workspace._id,
      invoiceNumber: 'INV-2026-0002',
      clientId: clientHotel._id,
      billingPeriodStart: daysAgo(30),
      billingPeriodEnd: new Date(),
      issueDate: daysAgo(2),
      dueDate: daysAgo(-13),
      subtotal: 12000,
      taxRatePercent: 18,
      taxAmount: 2160,
      adjustmentsAmount: 0,
      totalAmount: 14160,
      paidAmount: 14160,
      balanceDue: 0,
      status: 'paid',
      paymentTermsDays: 15,
      clientGstinSnapshot: '07BBBCG2345B1Z2',
      clientBillingAddressSnapshot: {
        street: '88 Aerocity Commercial Hub',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110037',
      },
      notes: 'Settled in full via UPI corporate transfer.',
      issuedBy: accountsUser._id,
    });

    await InvoiceLineItem.insertMany([
      {
        workspaceId: workspace._id,
        invoiceId: hotelInvoice._id,
        categoryId: catBedsheet._id,
        description: 'Bedsheet (Single/Double) — Verified Client Delivered & Accepted',
        quantityBilled: 240,
        unitPrice: 25,
        lineSubtotal: 6000,
        billableEventType: 'client_confirmed',
      },
      {
        workspaceId: workspace._id,
        invoiceId: hotelInvoice._id,
        categoryId: catTowel._id,
        description: 'Bath Towel — Verified Client Delivered & Accepted',
        quantityBilled: 300,
        unitPrice: 20,
        lineSubtotal: 6000,
        billableEventType: 'client_confirmed',
      },
    ]);

    await Payment.create({
      workspaceId: workspace._id,
      paymentReference: 'PAY-2026-0002',
      invoiceId: hotelInvoice._id,
      clientId: clientHotel._id,
      amount: 14160,
      paymentDate: daysAgo(1),
      paymentMethod: 'upi',
      transactionReference: 'UPI-HDFC-44901283',
      notes: 'Full invoice settlement from Cityview Luxury Hotel',
      recordedBy: accountsUser._id,
    });

    // =========================================================================
    // 7. Scenario 3: Metro General Hospital (Active Washing, In-Transit, Unallocated)
    // =========================================================================
    const hospCol1 = await Collection.create({
      workspaceId: workspace._id,
      collectionNumber: 'COL-2026-0003',
      clientId: clientHospital._id,
      locationId: hospitalLocIcu._id,
      collectionDate: daysAgo(2),
      pickupStaffId: intakeUser._id,
      vehicleReference: 'Sanitized Van DL-9M-5501',
      expectedBagCount: 4,
      actualBagCount: 4,
      notes: 'ICU bio-barrier gowns and surgical staff uniforms',
      status: 'completed',
    });

    const hospSpecs = [
      { code: 'BAG-00009', seal: 'SEAL-301', cat: catGown, qty: 100, status: 'completed' as const },
      { code: 'BAG-00010', seal: 'SEAL-302', cat: catGown, qty: 100, status: 'completed' as const },
      { code: 'BAG-00011', seal: 'SEAL-303', cat: catUniform, qty: 60, status: 'in_batch' as const },
      { code: 'BAG-00012', seal: 'SEAL-304', cat: catUniform, qty: 60, status: 'in_batch' as const },
    ];
    const hospItems: { bag: any; intakeCount: any; cat: any; qty: number }[] = [];

    for (const spec of hospSpecs) {
      const bag = await Bag.create({
        workspaceId: workspace._id,
        bagCode: spec.code,
        qrCodeData: `LL:BAG:${spec.code}`,
        collectionId: hospCol1._id,
        clientId: clientHospital._id,
        locationId: hospitalLocIcu._id,
        bagType: 'hospital_biohazard',
        sealTagNumber: spec.seal,
        status: spec.status,
        intakeTimestamp: daysAgo(2),
      });
      const intakeCount = await IntakeCount.create({
        workspaceId: workspace._id,
        collectionId: hospCol1._id,
        bagId: bag._id,
        clientId: clientHospital._id,
        categoryId: spec.cat._id,
        expectedQuantity: spec.qty,
        countedQuantity: spec.qty,
        allocatedToBatchQuantity: spec.qty,
        countedBy: intakeUser._id,
        countTimestamp: daysAgo(2, 1),
        countMethod: 'barcode',
        status: 'verified',
        hasDiscrepancy: false,
      });
      await InventoryMovement.create({
        workspaceId: workspace._id,
        movementType: 'INTAKE_RECEIVE',
        clientId: clientHospital._id,
        locationId: hospitalLocIcu._id,
        categoryId: spec.cat._id,
        quantity: spec.qty,
        sourceRefType: 'Bag',
        sourceRefId: bag.bagCode,
        performedBy: intakeUser._id,
      });
      hospItems.push({ bag, intakeCount, cat: spec.cat, qty: spec.qty });
    }

    const hospBatchGowns = await ProcessingBatch.create({
      workspaceId: workspace._id,
      batchNumber: 'BAT-2026-0004',
      processingMethod: 'sanitization',
      equipmentReference: 'Thermal Sanitizer #1 (80C)',
      assignedStaffId: processingUser._id,
      status: 'completed',
      totalQuantity: 200,
      isRewashBatch: false,
      startTime: daysAgo(1),
      completionTime: daysAgo(1, 2),
      notes: '80C thermal disinfection cycle for ICU gowns',
    });

    for (const item of hospItems.slice(0, 2)) {
      await BatchAllocation.create({
        workspaceId: workspace._id,
        batchId: hospBatchGowns._id,
        bagId: item.bag._id,
        intakeCountId: item.intakeCount._id,
        clientId: clientHospital._id,
        categoryId: item.cat._id,
        quantity: item.qty,
        isRewash: false,
        status: 'completed',
      });
    }

    const hospQcGowns = await QualityInspection.create({
      workspaceId: workspace._id,
      batchId: hospBatchGowns._id,
      clientId: clientHospital._id,
      categoryId: catGown._id,
      quantityInspected: 200,
      quantityPassed: 192,
      quantityRewash: 6,
      quantityDamaged: 2,
      quantityMissing: 0,
      reasonCodes: ['bio_stain', 'contaminated'],
      inspectorStaffId: qcUser._id,
      inspectionTimestamp: daysAgo(1, 3),
      notes: '192 passed sterile check; 6 held for rewash; 2 discarded due to contamination',
    });

    await InventoryMovement.insertMany([
      {
        workspaceId: workspace._id,
        movementType: 'QC_PASS',
        clientId: clientHospital._id,
        categoryId: catGown._id,
        quantity: 192,
        sourceRefType: 'QualityInspection',
        sourceRefId: hospQcGowns._id.toString(),
        performedBy: qcUser._id,
      },
      {
        workspaceId: workspace._id,
        movementType: 'QC_REWASH',
        clientId: clientHospital._id,
        categoryId: catGown._id,
        quantity: 6,
        sourceRefType: 'QualityInspection',
        sourceRefId: hospQcGowns._id.toString(),
        performedBy: qcUser._id,
      },
      {
        workspaceId: workspace._id,
        movementType: 'QC_DAMAGE',
        clientId: clientHospital._id,
        categoryId: catGown._id,
        quantity: 2,
        sourceRefType: 'QualityInspection',
        sourceRefId: hospQcGowns._id.toString(),
        performedBy: qcUser._id,
      },
    ]);

    await ExceptionRecord.create({
      workspaceId: workspace._id,
      exceptionType: 'contaminated',
      clientId: clientHospital._id,
      batchId: hospBatchGowns._id,
      categoryId: catGown._id,
      quantity: 2,
      reason: 'Irreversible chemical/bio stain flagged in thermal sanitization QC',
      isBillableToLaundry: false,
      resolutionStatus: 'reviewed',
      reportedBy: qcUser._id,
    });

    // Active washing batch (visible in Processing queue)
    const hospBatchUniforms = await ProcessingBatch.create({
      workspaceId: workspace._id,
      batchNumber: 'BAT-2026-0005',
      processingMethod: 'sanitization',
      equipmentReference: 'Thermal Sanitizer #2 (75C)',
      assignedStaffId: processingUser._id,
      status: 'washing',
      totalQuantity: 120,
      isRewashBatch: false,
      startTime: daysAgo(0, -1),
      notes: 'Currently mid-cycle sanitization for surgical staff uniforms',
    });

    for (const item of hospItems.slice(2, 4)) {
      await BatchAllocation.create({
        workspaceId: workspace._id,
        batchId: hospBatchUniforms._id,
        bagId: item.bag._id,
        intakeCountId: item.intakeCount._id,
        clientId: clientHospital._id,
        categoryId: item.cat._id,
        quantity: item.qty,
        isRewash: false,
        status: 'active',
      });
    }

    // In-transit dispatch awaiting hospital confirmation
    const hospDispatch = await Dispatch.create({
      workspaceId: workspace._id,
      dispatchNumber: 'DSP-2026-0003',
      clientId: clientHospital._id,
      locationId: hospitalLocIcu._id,
      dispatchDate: new Date(),
      deliveryStaffId: dispatchUser._id,
      vehicleReference: 'Sanitized Van DL-9M-5501',
      totalQuantity: 192,
      status: 'dispatched',
      deliveryNotes: 'En route to Metro General Hospital ICU Wing; awaiting nurse sign-off',
      departedAt: new Date(),
    });

    await DispatchItem.create({
      workspaceId: workspace._id,
      dispatchId: hospDispatch._id,
      clientId: clientHospital._id,
      categoryId: catGown._id,
      quantity: 192,
    });

    await InventoryMovement.create({
      workspaceId: workspace._id,
      movementType: 'DISPATCH_DEPART',
      clientId: clientHospital._id,
      locationId: hospitalLocIcu._id,
      categoryId: catGown._id,
      quantity: 192,
      sourceRefType: 'Dispatch',
      sourceRefId: hospDispatch.dispatchNumber,
      performedBy: dispatchUser._id,
    });

    // Fresh intake waiting at facility (unallocated, ready for batch allocation in UI)
    const hospColPending = await Collection.create({
      workspaceId: workspace._id,
      collectionNumber: 'COL-2026-0004',
      clientId: clientHospital._id,
      locationId: hospitalLocGeneral._id,
      collectionDate: new Date(),
      pickupStaffId: intakeUser._id,
      vehicleReference: 'Sanitized Van DL-9M-5501',
      expectedBagCount: 2,
      actualBagCount: 2,
      notes: 'General ward linen intake sorted & ready for wash allocation',
      status: 'received_at_facility',
    });

    const pendingSpecs = [
      { code: 'BAG-00013', seal: 'SEAL-305', cat: catBedsheet, qty: 150 },
      { code: 'BAG-00014', seal: 'SEAL-306', cat: catTowel, qty: 100 },
    ];
    for (const spec of pendingSpecs) {
      const bag = await Bag.create({
        workspaceId: workspace._id,
        bagCode: spec.code,
        qrCodeData: `LL:BAG:${spec.code}`,
        collectionId: hospColPending._id,
        clientId: clientHospital._id,
        locationId: hospitalLocGeneral._id,
        bagType: 'standard_canvas',
        sealTagNumber: spec.seal,
        status: 'sorted',
        intakeTimestamp: new Date(),
      });
      await IntakeCount.create({
        workspaceId: workspace._id,
        collectionId: hospColPending._id,
        bagId: bag._id,
        clientId: clientHospital._id,
        categoryId: spec.cat._id,
        expectedQuantity: spec.qty,
        countedQuantity: spec.qty,
        allocatedToBatchQuantity: 0,
        countedBy: intakeUser._id,
        countTimestamp: new Date(),
        countMethod: 'manual',
        status: 'verified',
        hasDiscrepancy: false,
      });
      await InventoryMovement.create({
        workspaceId: workspace._id,
        movementType: 'INTAKE_RECEIVE',
        clientId: clientHospital._id,
        locationId: hospitalLocGeneral._id,
        categoryId: spec.cat._id,
        quantity: spec.qty,
        sourceRefType: 'Bag',
        sourceRefId: bag.bagCode,
        performedBy: intakeUser._id,
      });
    }

    // =========================================================================
    // 8. Scenario 4: St. Xavier's College (Issued Invoice) + Hostel Block B (Awaiting QC)
    // =========================================================================
    const collegeCol = await Collection.create({
      workspaceId: workspace._id,
      collectionNumber: 'COL-2026-0005',
      clientId: clientCollege._id,
      locationId: collegeLocDining._id,
      collectionDate: daysAgo(10),
      pickupStaffId: intakeUser._id,
      vehicleReference: 'Van DL-1A-9876',
      expectedBagCount: 2,
      actualBagCount: 2,
      notes: 'Faculty guest house blankets and staff uniforms',
      status: 'completed',
    });

    const collegeSpecs = [
      { code: 'BAG-00015', seal: 'SEAL-401', cat: catShirtTrouser, qty: 180 },
      { code: 'BAG-00016', seal: 'SEAL-402', cat: catBlanket, qty: 80 },
    ];
    const collegeItems: { bag: any; intakeCount: any; cat: any; qty: number }[] = [];

    for (const spec of collegeSpecs) {
      const bag = await Bag.create({
        workspaceId: workspace._id,
        bagCode: spec.code,
        qrCodeData: `LL:BAG:${spec.code}`,
        collectionId: collegeCol._id,
        clientId: clientCollege._id,
        locationId: collegeLocDining._id,
        bagType: 'mesh_delicates',
        sealTagNumber: spec.seal,
        status: 'completed',
        intakeTimestamp: daysAgo(10),
      });
      const intakeCount = await IntakeCount.create({
        workspaceId: workspace._id,
        collectionId: collegeCol._id,
        bagId: bag._id,
        clientId: clientCollege._id,
        categoryId: spec.cat._id,
        expectedQuantity: spec.qty,
        countedQuantity: spec.qty,
        allocatedToBatchQuantity: spec.qty,
        countedBy: intakeUser._id,
        countTimestamp: daysAgo(10, 1),
        countMethod: 'manual',
        status: 'verified',
        hasDiscrepancy: false,
      });
      await InventoryMovement.create({
        workspaceId: workspace._id,
        movementType: 'INTAKE_RECEIVE',
        clientId: clientCollege._id,
        locationId: collegeLocDining._id,
        categoryId: spec.cat._id,
        quantity: spec.qty,
        sourceRefType: 'Bag',
        sourceRefId: bag.bagCode,
        performedBy: intakeUser._id,
      });
      collegeItems.push({ bag, intakeCount, cat: spec.cat, qty: spec.qty });
    }

    const collegeBatch = await ProcessingBatch.create({
      workspaceId: workspace._id,
      batchNumber: 'BAT-2026-0006',
      processingMethod: 'dry_clean',
      equipmentReference: 'Hydrocarbon Dry-Clean Unit #1',
      assignedStaffId: processingUser._id,
      status: 'completed',
      totalQuantity: 260,
      isRewashBatch: false,
      startTime: daysAgo(9),
      completionTime: daysAgo(9, 2),
      notes: 'Gentle dry-clean & steam finishing for guest house blankets and blazers',
    });

    for (const item of collegeItems) {
      await BatchAllocation.create({
        workspaceId: workspace._id,
        batchId: collegeBatch._id,
        bagId: item.bag._id,
        intakeCountId: item.intakeCount._id,
        clientId: clientCollege._id,
        categoryId: item.cat._id,
        quantity: item.qty,
        isRewash: false,
        status: 'completed',
      });
    }

    const collegeQc1 = await QualityInspection.create({
      workspaceId: workspace._id,
      batchId: collegeBatch._id,
      clientId: clientCollege._id,
      categoryId: catShirtTrouser._id,
      quantityInspected: 180,
      quantityPassed: 180,
      quantityRewash: 0,
      quantityDamaged: 0,
      quantityMissing: 0,
      reasonCodes: [],
      inspectorStaffId: qcUser._id,
      inspectionTimestamp: daysAgo(9, 3),
    });

    const collegeQc2 = await QualityInspection.create({
      workspaceId: workspace._id,
      batchId: collegeBatch._id,
      clientId: clientCollege._id,
      categoryId: catBlanket._id,
      quantityInspected: 80,
      quantityPassed: 80,
      quantityRewash: 0,
      quantityDamaged: 0,
      quantityMissing: 0,
      reasonCodes: [],
      inspectorStaffId: qcUser._id,
      inspectionTimestamp: daysAgo(9, 3),
    });

    await InventoryMovement.insertMany([
      {
        workspaceId: workspace._id,
        movementType: 'QC_PASS',
        clientId: clientCollege._id,
        categoryId: catShirtTrouser._id,
        quantity: 180,
        sourceRefType: 'QualityInspection',
        sourceRefId: collegeQc1._id.toString(),
        performedBy: qcUser._id,
      },
      {
        workspaceId: workspace._id,
        movementType: 'QC_PASS',
        clientId: clientCollege._id,
        categoryId: catBlanket._id,
        quantity: 80,
        sourceRefType: 'QualityInspection',
        sourceRefId: collegeQc2._id.toString(),
        performedBy: qcUser._id,
      },
    ]);

    const collegeDispatch = await Dispatch.create({
      workspaceId: workspace._id,
      dispatchNumber: 'DSP-2026-0004',
      clientId: clientCollege._id,
      locationId: collegeLocDining._id,
      dispatchDate: daysAgo(8),
      deliveryStaffId: dispatchUser._id,
      vehicleReference: 'Van DL-4S-3344',
      totalQuantity: 260,
      status: 'delivered',
      deliveryNotes: 'Delivered hanger racks and sealed blanket packs',
      departedAt: daysAgo(8),
      deliveredAt: daysAgo(8, 2),
    });

    await DispatchItem.insertMany([
      {
        workspaceId: workspace._id,
        dispatchId: collegeDispatch._id,
        clientId: clientCollege._id,
        categoryId: catShirtTrouser._id,
        quantity: 180,
      },
      {
        workspaceId: workspace._id,
        dispatchId: collegeDispatch._id,
        clientId: clientCollege._id,
        categoryId: catBlanket._id,
        quantity: 80,
      },
    ]);

    await DeliveryConfirmation.create({
      workspaceId: workspace._id,
      dispatchId: collegeDispatch._id,
      clientId: clientCollege._id,
      locationId: collegeLocDining._id,
      receiverName: 'Prof. Ritu Deshmukh',
      receiverRole: 'Faculty Coordinator',
      confirmationTimestamp: daysAgo(8, 2),
      itemsSent: 260,
      itemsReceivedAccepted: 260,
      itemsMissing: 0,
      itemsDamaged: 0,
      disputedQuantity: 0,
      status: 'fully_accepted',
      notes: 'Complete count verified at guest house reception.',
    });

    await InventoryMovement.insertMany([
      {
        workspaceId: workspace._id,
        movementType: 'CLIENT_CONFIRM',
        clientId: clientCollege._id,
        categoryId: catShirtTrouser._id,
        quantity: 180,
        sourceRefType: 'DeliveryConfirmation',
        sourceRefId: collegeDispatch.dispatchNumber,
        performedBy: adminUser._id,
      },
      {
        workspaceId: workspace._id,
        movementType: 'CLIENT_CONFIRM',
        clientId: clientCollege._id,
        categoryId: catBlanket._id,
        quantity: 80,
        sourceRefType: 'DeliveryConfirmation',
        sourceRefId: collegeDispatch.dispatchNumber,
        performedBy: adminUser._id,
      },
    ]);

    const collegeStatement = await ReconciliationStatement.create({
      workspaceId: workspace._id,
      statementNumber: 'REC-2026-0003',
      clientId: clientCollege._id,
      periodStart: daysAgo(30),
      periodEnd: new Date(),
      summaryTotals: {
        received: 260,
        processing: 260,
        passed: 260,
        rewash: 0,
        damaged: 0,
        missing: 0,
        dispatched: 260,
        confirmed: 260,
        inTransit: 0,
        disputed: 0,
        unresolvedVariance: 0,
      },
      status: 'resolved',
      generatedBy: accountsUser._id,
      notes: '100% matched across Shirts/Trousers and Blankets.',
    });

    await ReconciliationItem.insertMany([
      {
        workspaceId: workspace._id,
        statementId: collegeStatement._id,
        categoryId: catShirtTrouser._id,
        receivedQty: 180,
        allocatedProcessingQty: 180,
        passedQty: 180,
        rewashQty: 0,
        damagedQty: 0,
        eligibleDispatchQty: 0,
        dispatchedQty: 180,
        clientConfirmedQty: 180,
        inTransitQty: 0,
        disputedQty: 0,
        mismatchQty: 0,
        status: 'matched',
      },
      {
        workspaceId: workspace._id,
        statementId: collegeStatement._id,
        categoryId: catBlanket._id,
        receivedQty: 80,
        allocatedProcessingQty: 80,
        passedQty: 80,
        rewashQty: 0,
        damagedQty: 0,
        eligibleDispatchQty: 0,
        dispatchedQty: 80,
        clientConfirmedQty: 80,
        inTransitQty: 0,
        disputedQty: 0,
        mismatchQty: 0,
        status: 'matched',
      },
    ]);

    const collegeInvoice = await Invoice.create({
      workspaceId: workspace._id,
      invoiceNumber: 'INV-2026-0003',
      clientId: clientCollege._id,
      billingPeriodStart: daysAgo(30),
      billingPeriodEnd: new Date(),
      issueDate: daysAgo(7),
      dueDate: daysAgo(-23),
      subtotal: 11500,
      taxRatePercent: 18,
      taxAmount: 2070,
      adjustmentsAmount: 0,
      totalAmount: 13570,
      paidAmount: 0,
      balanceDue: 13570,
      status: 'issued',
      paymentTermsDays: 30,
      clientGstinSnapshot: '07DDDSX4567D1Z4',
      clientBillingAddressSnapshot: {
        street: '5 Institutional Area, South Campus',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110021',
      },
      notes: 'Issued invoice awaiting university bursar approval.',
      issuedBy: accountsUser._id,
    });

    await InvoiceLineItem.insertMany([
      {
        workspaceId: workspace._id,
        invoiceId: collegeInvoice._id,
        categoryId: catShirtTrouser._id,
        description: 'Shirt & Trouser — Verified Client Delivered & Accepted',
        quantityBilled: 180,
        unitPrice: 35,
        lineSubtotal: 6300,
        billableEventType: 'client_confirmed',
      },
      {
        workspaceId: workspace._id,
        invoiceId: collegeInvoice._id,
        categoryId: catBlanket._id,
        description: 'Blanket / Quilt — Verified Client Delivered & Accepted',
        quantityBilled: 80,
        unitPrice: 65,
        lineSubtotal: 5200,
        billableEventType: 'client_confirmed',
      },
    ]);

    // Hostel Block B batch awaiting QC inspection
    const hostelColB = await Collection.create({
      workspaceId: workspace._id,
      collectionNumber: 'COL-2026-0006',
      clientId: clientHostel._id,
      locationId: hostelLocBlockB._id,
      collectionDate: new Date(),
      pickupStaffId: intakeUser._id,
      vehicleReference: 'Van DL-1A-9876',
      expectedBagCount: 2,
      actualBagCount: 2,
      notes: 'Block B Girls Wing weekly bedsheet pickup',
      status: 'completed',
    });

    const hostelQcBatch = await ProcessingBatch.create({
      workspaceId: workspace._id,
      batchNumber: 'BAT-2026-0007',
      processingMethod: 'standard_wash',
      equipmentReference: 'Commercial Washer #3 (60kg)',
      assignedStaffId: processingUser._id,
      status: 'awaiting_qc',
      totalQuantity: 120,
      isRewashBatch: false,
      startTime: daysAgo(0, -2),
      notes: 'Wash and tumble dry complete; staged on QC inspection table',
    });

    for (const [idx, code] of ['BAG-00017', 'BAG-00018'].entries()) {
      const bag = await Bag.create({
        workspaceId: workspace._id,
        bagCode: code,
        qrCodeData: `LL:BAG:${code}`,
        collectionId: hostelColB._id,
        clientId: clientHostel._id,
        locationId: hostelLocBlockB._id,
        bagType: 'standard_canvas',
        sealTagNumber: `SEAL-${501 + idx}`,
        status: 'in_batch',
        intakeTimestamp: new Date(),
      });
      const intakeCount = await IntakeCount.create({
        workspaceId: workspace._id,
        collectionId: hostelColB._id,
        bagId: bag._id,
        clientId: clientHostel._id,
        categoryId: catBedsheet._id,
        expectedQuantity: 60,
        countedQuantity: 60,
        allocatedToBatchQuantity: 60,
        countedBy: intakeUser._id,
        countTimestamp: new Date(),
        countMethod: 'manual',
        status: 'verified',
        hasDiscrepancy: false,
      });
      await BatchAllocation.create({
        workspaceId: workspace._id,
        batchId: hostelQcBatch._id,
        bagId: bag._id,
        intakeCountId: intakeCount._id,
        clientId: clientHostel._id,
        categoryId: catBedsheet._id,
        quantity: 60,
        isRewash: false,
        status: 'active',
      });
      await InventoryMovement.create({
        workspaceId: workspace._id,
        movementType: 'INTAKE_RECEIVE',
        clientId: clientHostel._id,
        locationId: hostelLocBlockB._id,
        categoryId: catBedsheet._id,
        quantity: 60,
        sourceRefType: 'Bag',
        sourceRefId: bag.bagCode,
        performedBy: intakeUser._id,
      });
    }

    // Scheduled upcoming collection
    await Collection.create({
      workspaceId: workspace._id,
      collectionNumber: 'COL-2026-0007',
      clientId: clientHostel._id,
      locationId: hostelLocBlockA._id,
      collectionDate: new Date(),
      pickupStaffId: intakeUser._id,
      vehicleReference: 'Van DL-1A-9876',
      expectedBagCount: 4,
      actualBagCount: 0,
      notes: 'Scheduled evening pickup for Hostel Block A',
      status: 'scheduled',
    });

    console.log('[Seed] Complete multi-client operational dataset seeded successfully!');
    await disconnectDB();
  } catch (err) {
    console.error('[Seed] Error seeding database:', err);
    process.exit(1);
  }
};

if (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js')) {
  seedDatabase();
}
