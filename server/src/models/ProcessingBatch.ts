import mongoose, { Schema, Document } from 'mongoose';

export type BatchStatus = 
  | 'created'
  | 'awaiting_processing'
  | 'washing'
  | 'drying'
  | 'finishing'
  | 'awaiting_qc'
  | 'completed'
  | 'on_hold'
  | 'cancelled';

export type ProcessingMethod = 
  | 'standard_wash'
  | 'heavy_wash'
  | 'delicates'
  | 'sanitization'
  | 'dry_clean';

export interface IProcessingBatch extends Document {
  workspaceId: mongoose.Types.ObjectId;
  batchNumber: string; // e.g. "BAT-2026-0001"
  processingMethod: ProcessingMethod;
  equipmentReference: string; // e.g. "Commercial Washer #3"
  assignedStaffId: mongoose.Types.ObjectId;
  status: BatchStatus;
  totalQuantity: number;
  isRewashBatch: boolean;
  startTime?: Date;
  completionTime?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProcessingBatchSchema = new Schema<IProcessingBatch>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    batchNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    processingMethod: {
      type: String,
      enum: ['standard_wash', 'heavy_wash', 'delicates', 'sanitization', 'dry_clean'],
      default: 'standard_wash',
    },
    equipmentReference: { type: String, required: true },
    assignedStaffId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: [
        'created',
        'awaiting_processing',
        'washing',
        'drying',
        'finishing',
        'awaiting_qc',
        'completed',
        'on_hold',
        'cancelled',
      ],
      default: 'created',
      index: true,
    },
    totalQuantity: { type: Number, default: 0, min: 0 },
    isRewashBatch: { type: Boolean, default: false },
    startTime: { type: Date },
    completionTime: { type: Date },
    notes: { type: String },
  },
  { timestamps: true }
);

export const ProcessingBatch = mongoose.model<IProcessingBatch>(
  'ProcessingBatch',
  ProcessingBatchSchema
);
