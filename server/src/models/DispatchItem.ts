import mongoose, { Schema, Document } from 'mongoose';

export interface IDispatchItem extends Document {
  workspaceId: mongoose.Types.ObjectId;
  dispatchId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  quantity: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DispatchItemSchema = new Schema<IDispatchItem>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    dispatchId: { type: Schema.Types.ObjectId, ref: 'Dispatch', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ItemCategory', required: true, index: true },
    quantity: { type: Number, required: true, min: 1 },
    notes: { type: String },
  },
  { timestamps: true }
);

export const DispatchItem = mongoose.model<IDispatchItem>('DispatchItem', DispatchItemSchema);
