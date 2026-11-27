import { Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Invoice } from '../models/Invoice.js';
import { InvoiceLineItem } from '../models/InvoiceLineItem.js';
import { Payment } from '../models/Payment.js';
import { Client } from '../models/Client.js';
import { PricingPlan } from '../models/PricingPlan.js';
import { ItemCategory } from '../models/ItemCategory.js';
import { DeliveryConfirmation } from '../models/DeliveryConfirmation.js';
import { Dispatch } from '../models/Dispatch.js';
import { DispatchItem } from '../models/DispatchItem.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const previewInvoice = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { clientId, periodStart, periodEnd } = req.body;

    const client = await Client.findOne({
      _id: clientId,
      workspaceId: req.user!.workspaceId,
    }).populate('pricingPlanId');

    if (!client) {
      sendError(res, 'Client not found.', 404);
      return;
    }

    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    // Get pricing plan or fallback to category defaults
    let pricingPlan = client.pricingPlanId as any;
    if (!pricingPlan) {
      pricingPlan = await PricingPlan.findOne({
        workspaceId: req.user!.workspaceId,
        clientId: client._id,
        isActive: true,
      });
    }

    const categories = await ItemCategory.find({
      workspaceId: req.user!.workspaceId,
      isActive: true,
    });

    const priceMap = new Map<string, number>();
    for (const cat of categories) {
      priceMap.set(cat._id.toString(), cat.defaultUnitPrice);
    }

    if (pricingPlan && pricingPlan.categoryPrices) {
      for (const cp of pricingPlan.categoryPrices) {
        priceMap.set(cp.categoryId.toString(), cp.unitPrice);
      }
    }

    // Billable service records: client confirmed accepted quantities
    const dispatches = await Dispatch.find({
      workspaceId: req.user!.workspaceId,
      clientId: client._id,
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const dispatchIds = dispatches.map((d) => d._id);
    const confirmations = await DeliveryConfirmation.find({
      dispatchId: { $in: dispatchIds },
    });

    // Sum accepted quantities per category
    const confirmedQtyByCat = new Map<string, number>();
    for (const d of dispatches) {
      const conf = confirmations.find((c) => c.dispatchId.toString() === d._id.toString());
      if (conf) {
        const items = await DispatchItem.find({ dispatchId: d._id });
        for (const it of items) {
          const current = confirmedQtyByCat.get(it.categoryId.toString()) || 0;
          confirmedQtyByCat.set(it.categoryId.toString(), current + it.quantity);
        }
      }
    }

    const lineItems: any[] = [];
    let subtotal = 0;

    for (const cat of categories) {
      const qty = confirmedQtyByCat.get(cat._id.toString()) || 0;
      if (qty > 0) {
        const unitPrice = priceMap.get(cat._id.toString()) || cat.defaultUnitPrice;
        const lineTotal = qty * unitPrice;
        subtotal += lineTotal;

        lineItems.push({
          categoryId: cat._id,
          description: `${cat.name} — Verified Client Delivered & Accepted`,
          quantityBilled: qty,
          unitPrice,
          lineSubtotal: lineTotal,
          billableEventType: 'client_confirmed',
        });
      }
    }

    // Monthly fixed fee if configured
    if (pricingPlan && pricingPlan.fixedMonthlyFee > 0) {
      subtotal += pricingPlan.fixedMonthlyFee;
      lineItems.push({
        description: 'Fixed Monthly Operations & Sanitization Service Fee',
        quantityBilled: 1,
        unitPrice: pricingPlan.fixedMonthlyFee,
        lineSubtotal: pricingPlan.fixedMonthlyFee,
        billableEventType: 'fixed_monthly_fee',
      });
    }

    const taxRatePercent = pricingPlan?.taxPercent ?? 18;
    const taxAmount = Math.round((subtotal * taxRatePercent) / 100);
    const totalAmount = subtotal + taxAmount;

    sendSuccess(res, {
      client,
      billingPeriod: { start: startDate, end: endDate },
      lineItems,
      subtotal,
      taxRatePercent,
      taxAmount,
      totalAmount,
    }, 'Invoice preview calculated');
  } catch (error) {
    next(error);
  }
};

export const generateInvoice = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { clientId, periodStart, periodEnd, adjustmentsAmount = 0, notes } = req.body;

    const client = await Client.findOne({
      _id: clientId,
      workspaceId: req.user!.workspaceId,
    }).populate('pricingPlanId');

    if (!client) {
      sendError(res, 'Client not found.', 404);
      return;
    }

    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    // Calculate line items
    let pricingPlan = client.pricingPlanId as any;
    if (!pricingPlan) {
      pricingPlan = await PricingPlan.findOne({
        workspaceId: req.user!.workspaceId,
        clientId: client._id,
        isActive: true,
      });
    }

    const categories = await ItemCategory.find({
      workspaceId: req.user!.workspaceId,
      isActive: true,
    });

    const priceMap = new Map<string, number>();
    for (const cat of categories) {
      priceMap.set(cat._id.toString(), cat.defaultUnitPrice);
    }
    if (pricingPlan && pricingPlan.categoryPrices) {
      for (const cp of pricingPlan.categoryPrices) {
        priceMap.set(cp.categoryId.toString(), cp.unitPrice);
      }
    }

    const dispatches = await Dispatch.find({
      workspaceId: req.user!.workspaceId,
      clientId: client._id,
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const dispatchIds = dispatches.map((d) => d._id);
    const confirmations = await DeliveryConfirmation.find({
      dispatchId: { $in: dispatchIds },
    });

    const confirmedQtyByCat = new Map<string, number>();
    for (const d of dispatches) {
      const conf = confirmations.find((c) => c.dispatchId.toString() === d._id.toString());
      if (conf) {
        const items = await DispatchItem.find({ dispatchId: d._id });
        for (const it of items) {
          const current = confirmedQtyByCat.get(it.categoryId.toString()) || 0;
          confirmedQtyByCat.set(it.categoryId.toString(), current + it.quantity);
        }
      }
    }

    const lineItemsData: any[] = [];
    let subtotal = 0;

    for (const cat of categories) {
      const qty = confirmedQtyByCat.get(cat._id.toString()) || 0;
      if (qty > 0) {
        const unitPrice = priceMap.get(cat._id.toString()) || cat.defaultUnitPrice;
        const lineTotal = qty * unitPrice;
        subtotal += lineTotal;

        lineItemsData.push({
          categoryId: cat._id,
          description: `${cat.name} — Verified Client Delivered & Accepted`,
          quantityBilled: qty,
          unitPrice,
          lineSubtotal: lineTotal,
          billableEventType: 'client_confirmed',
        });
      }
    }

    if (pricingPlan && pricingPlan.fixedMonthlyFee > 0) {
      subtotal += pricingPlan.fixedMonthlyFee;
      lineItemsData.push({
        description: 'Fixed Monthly Operations & Sanitization Service Fee',
        quantityBilled: 1,
        unitPrice: pricingPlan.fixedMonthlyFee,
        lineSubtotal: pricingPlan.fixedMonthlyFee,
        billableEventType: 'fixed_monthly_fee',
      });
    }

    const taxRatePercent = pricingPlan?.taxPercent ?? 18;
    const taxAmount = Math.round((subtotal * taxRatePercent) / 100);
    const totalAmount = Math.max(0, subtotal + taxAmount - adjustmentsAmount);

    const count = await Invoice.countDocuments({ workspaceId: req.user!.workspaceId });
    const year = new Date().getFullYear();
    const invoiceNumber = `INV-${year}-${String(count + 1).padStart(4, '0')}`;

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + (client.paymentTermsDays || 30));

    const invoice = await Invoice.create({
      workspaceId: req.user!.workspaceId,
      invoiceNumber,
      clientId: client._id,
      billingPeriodStart: startDate,
      billingPeriodEnd: endDate,
      issueDate: new Date(),
      dueDate,
      subtotal,
      taxRatePercent,
      taxAmount,
      adjustmentsAmount,
      totalAmount,
      paidAmount: 0,
      balanceDue: totalAmount,
      status: 'issued',
      paymentTermsDays: client.paymentTermsDays || 30,
      clientGstinSnapshot: client.gstin,
      clientBillingAddressSnapshot: client.billingAddress || {
        street: 'Main Campus',
        city: 'City',
        state: 'State',
        pincode: '000000',
      },
      notes,
      issuedBy: req.user!.userId,
    });

    // Save line items
    await Promise.all(
      lineItemsData.map((li) =>
        InvoiceLineItem.create({
          ...li,
          workspaceId: req.user!.workspaceId,
          invoiceId: invoice._id,
        })
      )
    );

    sendSuccess(res, invoice, 'Invoice generated and issued successfully.', 201);
  } catch (error) {
    next(error);
  }
};

export const recordPayment = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { invoiceId, amount, paymentMethod = 'bank_transfer', transactionReference, notes } = req.body;

    const invoice = await Invoice.findOne({
      _id: invoiceId,
      workspaceId: req.user!.workspaceId,
    });

    if (!invoice) {
      sendError(res, 'Invoice not found.', 404);
      return;
    }

    const payAmount = Number(amount);
    if (payAmount <= 0) {
      sendError(res, 'Payment amount must be greater than zero.', 400);
      return;
    }

    if (payAmount > invoice.balanceDue) {
      sendError(
        res,
        `Payment amount (₹${payAmount}) cannot exceed outstanding invoice balance (₹${invoice.balanceDue}).`,
        400
      );
      return;
    }

    const count = await Payment.countDocuments({ workspaceId: req.user!.workspaceId });
    const year = new Date().getFullYear();
    const paymentReference = `PAY-${year}-${String(count + 1).padStart(4, '0')}`;

    const payment = await Payment.create({
      workspaceId: req.user!.workspaceId,
      paymentReference,
      invoiceId: invoice._id,
      clientId: invoice.clientId,
      amount: payAmount,
      paymentDate: new Date(),
      paymentMethod,
      transactionReference,
      notes,
      recordedBy: req.user!.userId,
    });

    // Update invoice financial balances
    invoice.paidAmount += payAmount;
    invoice.balanceDue = Math.max(0, invoice.balanceDue - payAmount);
    if (invoice.balanceDue === 0) {
      invoice.status = 'paid';
    } else {
      invoice.status = 'partially_paid';
    }
    await invoice.save();

    sendSuccess(
      res,
      { payment, updatedInvoice: invoice },
      'Payment recorded and outstanding balances updated.',
      201
    );
  } catch (error) {
    next(error);
  }
};

export const getInvoices = async (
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
    const [invoices, total] = await Promise.all([
      Invoice.find(query)
        .populate('clientId', 'organizationName clientCode gstin')
        .populate('issuedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Invoice.countDocuments(query),
    ]);

    sendSuccess(res, invoices, 'Invoices retrieved', 200, {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

export const getInvoiceById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const invoice = await Invoice.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    })
      .populate('clientId')
      .populate('issuedBy', 'name');

    if (!invoice) {
      sendError(res, 'Invoice not found.', 404);
      return;
    }

    if (req.user!.role === 'client' && req.user!.clientId !== invoice.clientId._id.toString()) {
      sendError(res, 'Forbidden.', 403);
      return;
    }

    const lineItems = await InvoiceLineItem.find({ invoiceId: invoice._id });
    const payments = await Payment.find({ invoiceId: invoice._id }).populate('recordedBy', 'name');

    sendSuccess(res, { invoice, lineItems, payments }, 'Invoice details retrieved');
  } catch (error) {
    next(error);
  }
};
