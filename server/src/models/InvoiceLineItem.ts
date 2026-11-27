import mongoose, { Schema, Document } from 'mongoose';

export interface IInvoiceLineItem extends Document {
  workspaceId: mongoose.Types.ObjectId;
  invoiceId: mongoose.Types.ObjectId;
  categoryId?: mongoose.Types.ObjectId;
  description: string;
  quantityBilled: number;
  unitPrice: number;
  lineSubtotal: number;
  billableEventType: 'client_confirmed' | 'dispatched' | 'fixed_monthly_fee' | 'approved_adjustment';
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceLineItemSchema = new Schema<IInvoiceLineItem>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'Invoice', required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ItemCategory', default: null },
    description: { type: String, required: true },
    quantityBilled: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineSubtotal: { type: Number, required: true, min: 0 },
    billableEventType: {
      type: String,
      enum: ['client_confirmed', 'dispatched', 'fixed_monthly_fee', 'approved_adjustment'],
      default: 'client_confirmed',
    },
  },
  { timestamps: true }
);

export const InvoiceLineItem = mongoose.model<IInvoiceLineItem>(
  'InvoiceLineItem',
  InvoiceLineItemSchema
);
