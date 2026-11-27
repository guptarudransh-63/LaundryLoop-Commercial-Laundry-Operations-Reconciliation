import mongoose, { Schema, Document } from 'mongoose';

export type ExceptionType = 'damaged' | 'missing' | 'stained_irreversible' | 'contaminated';

export interface IExceptionRecord extends Document {
  workspaceId: mongoose.Types.ObjectId;
  exceptionType: ExceptionType;
  clientId: mongoose.Types.ObjectId;
  batchId?: mongoose.Types.ObjectId;
  bagId?: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  quantity: number;
  reason: string;
  isBillableToLaundry: boolean;
  resolutionStatus: 'reported' | 'reviewed' | 'settled' | 'written_off';
  reportedBy: mongoose.Types.ObjectId;
  resolvedBy?: mongoose.Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ExceptionRecordSchema = new Schema<IExceptionRecord>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    exceptionType: {
      type: String,
      enum: ['damaged', 'missing', 'stained_irreversible', 'contaminated'],
      required: true,
      index: true,
    },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    batchId: { type: Schema.Types.ObjectId, ref: 'ProcessingBatch', default: null },
    bagId: { type: Schema.Types.ObjectId, ref: 'Bag', default: null },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ItemCategory', required: true, index: true },
    quantity: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true },
    isBillableToLaundry: { type: Boolean, default: false },
    resolutionStatus: {
      type: String,
      enum: ['reported', 'reviewed', 'settled', 'written_off'],
      default: 'reported',
      index: true,
    },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    notes: { type: String },
  },
  { timestamps: true }
);

export const ExceptionRecord = mongoose.model<IExceptionRecord>(
  'ExceptionRecord',
  ExceptionRecordSchema
);
