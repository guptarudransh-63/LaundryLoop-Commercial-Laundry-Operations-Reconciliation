import mongoose, { Schema, Document } from 'mongoose';

export interface ICountAdjustment {
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  adjustedBy: mongoose.Types.ObjectId;
  adjustedAt: Date;
}

export interface IIntakeCount extends Document {
  workspaceId: mongoose.Types.ObjectId;
  collectionId: mongoose.Types.ObjectId;
  bagId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  expectedQuantity: number;
  countedQuantity: number;
  allocatedToBatchQuantity: number; // tracks how many units entered batches
  countedBy: mongoose.Types.ObjectId;
  countTimestamp: Date;
  countMethod: 'manual' | 'barcode' | 'weight_derived';
  status: 'draft' | 'verified' | 'adjusted';
  hasDiscrepancy: boolean;
  notes?: string;
  adjustments: ICountAdjustment[];
  createdAt: Date;
  updatedAt: Date;
}

const CountAdjustmentSchema = new Schema<ICountAdjustment>(
  {
    previousQuantity: { type: Number, required: true },
    newQuantity: { type: Number, required: true },
    reason: { type: String, required: true },
    adjustedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    adjustedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const IntakeCountSchema = new Schema<IIntakeCount>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    collectionId: { type: Schema.Types.ObjectId, ref: 'Collection', required: true, index: true },
    bagId: { type: Schema.Types.ObjectId, ref: 'Bag', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ItemCategory', required: true, index: true },
    expectedQuantity: { type: Number, default: 0, min: 0 },
    countedQuantity: { type: Number, required: true, min: 0 },
    allocatedToBatchQuantity: { type: Number, default: 0, min: 0 },
    countedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    countTimestamp: { type: Date, default: Date.now },
    countMethod: {
      type: String,
      enum: ['manual', 'barcode', 'weight_derived'],
      default: 'manual',
    },
    status: {
      type: String,
      enum: ['draft', 'verified', 'adjusted'],
      default: 'verified',
    },
    hasDiscrepancy: { type: Boolean, default: false },
    notes: { type: String },
    adjustments: [CountAdjustmentSchema],
  },
  { timestamps: true }
);

// One count record per bag and item category
IntakeCountSchema.index({ bagId: 1, categoryId: 1 }, { unique: true });

export const IntakeCount = mongoose.model<IIntakeCount>('IntakeCount', IntakeCountSchema);
