import mongoose, { Schema, Document } from 'mongoose';

export interface IBatchAllocation extends Document {
  workspaceId: mongoose.Types.ObjectId;
  batchId: mongoose.Types.ObjectId;
  bagId: mongoose.Types.ObjectId;
  intakeCountId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  quantity: number;
  isRewash: boolean;
  status: 'active' | 'completed' | 'released';
  createdAt: Date;
  updatedAt: Date;
}

const BatchAllocationSchema = new Schema<IBatchAllocation>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    batchId: { type: Schema.Types.ObjectId, ref: 'ProcessingBatch', required: true, index: true },
    bagId: { type: Schema.Types.ObjectId, ref: 'Bag', required: true, index: true },
    intakeCountId: { type: Schema.Types.ObjectId, ref: 'IntakeCount', required: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ItemCategory', required: true, index: true },
    quantity: { type: Number, required: true, min: 1 },
    isRewash: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['active', 'completed', 'released'],
      default: 'active',
      index: true,
    },
  },
  { timestamps: true }
);

export const BatchAllocation = mongoose.model<IBatchAllocation>(
  'BatchAllocation',
  BatchAllocationSchema
);
