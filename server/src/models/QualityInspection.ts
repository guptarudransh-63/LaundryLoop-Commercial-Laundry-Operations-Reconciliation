import mongoose, { Schema, Document } from 'mongoose';

export interface IQualityInspection extends Document {
  workspaceId: mongoose.Types.ObjectId;
  batchId: mongoose.Types.ObjectId;
  bagId?: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  quantityInspected: number;
  quantityPassed: number;
  quantityRewash: number;
  quantityDamaged: number;
  quantityMissing: number;
  reasonCodes: string[];
  inspectorStaffId: mongoose.Types.ObjectId;
  inspectionTimestamp: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const QualityInspectionSchema = new Schema<IQualityInspection>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    batchId: { type: Schema.Types.ObjectId, ref: 'ProcessingBatch', required: true, index: true },
    bagId: { type: Schema.Types.ObjectId, ref: 'Bag', default: null, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ItemCategory', required: true, index: true },
    quantityInspected: { type: Number, required: true, min: 1 },
    quantityPassed: { type: Number, required: true, min: 0 },
    quantityRewash: { type: Number, default: 0, min: 0 },
    quantityDamaged: { type: Number, default: 0, min: 0 },
    quantityMissing: { type: Number, default: 0, min: 0 },
    reasonCodes: [{ type: String }],
    inspectorStaffId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    inspectionTimestamp: { type: Date, default: Date.now },
    notes: { type: String },
  },
  { timestamps: true }
);

export const QualityInspection = mongoose.model<IQualityInspection>(
  'QualityInspection',
  QualityInspectionSchema
);
