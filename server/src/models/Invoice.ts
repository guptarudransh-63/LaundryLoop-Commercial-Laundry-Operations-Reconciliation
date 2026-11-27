import mongoose, { Schema, Document } from 'mongoose';

export type InvoiceStatus = 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue' | 'void';

export interface IInvoice extends Document {
  workspaceId: mongoose.Types.ObjectId;
  invoiceNumber: string; // e.g. "INV-2026-0001"
  clientId: mongoose.Types.ObjectId;
  billingPeriodStart: Date;
  billingPeriodEnd: Date;
  issueDate: Date;
  dueDate: Date;
  subtotal: number;
  taxRatePercent: number; // e.g. 18
  taxAmount: number;
  adjustmentsAmount: number; // discounts or credits
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  status: InvoiceStatus;
  paymentTermsDays: number;
  clientGstinSnapshot?: string;
  clientBillingAddressSnapshot: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  notes?: string;
  issuedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceSchema = new Schema<IInvoice>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    billingPeriodStart: { type: Date, required: true },
    billingPeriodEnd: { type: Date, required: true },
    issueDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    subtotal: { type: Number, required: true, min: 0 },
    taxRatePercent: { type: Number, default: 18, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    adjustmentsAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    balanceDue: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['draft', 'issued', 'partially_paid', 'paid', 'overdue', 'void'],
      default: 'draft',
      index: true,
    },
    paymentTermsDays: { type: Number, default: 30 },
    clientGstinSnapshot: { type: String },
    clientBillingAddressSnapshot: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
    },
    notes: { type: String },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const Invoice = mongoose.model<IInvoice>('Invoice', InvoiceSchema);
