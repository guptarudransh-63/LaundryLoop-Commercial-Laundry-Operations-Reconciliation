import mongoose, { Schema, Document } from 'mongoose';

export type ResolutionStatus = 'open' | 'in_progress' | 'resolved';

export interface IReconciliationResolution extends Document {
  workspaceId: mongoose.Types.ObjectId;
  statementId: mongoose.Types.ObjectId;
  reconciliationItemId: mongoose.Types.ObjectId;
  discrepancyType: 'shortage_in_transit' | 'damaged_in_transit' | 'processing_loss' | 'counting_error';
  discrepancyQuantity: number;
  authorizedAdjustmentQuantity: number;
  resolutionReason: string;
  responsibleStaffId?: mongoose.Types.ObjectId;
  deadline?: Date;
  status: ResolutionStatus;
  investigationNotes?: string;
  resolvedBy?: mongoose.Types.ObjectId;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ReconciliationResolutionSchema = new Schema<IReconciliationResolution>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    statementId: { type: Schema.Types.ObjectId, ref: 'ReconciliationStatement', required: true, index: true },
    reconciliationItemId: { type: Schema.Types.ObjectId, ref: 'ReconciliationItem', required: true, index: true },
    discrepancyType: {
      type: String,
      enum: ['shortage_in_transit', 'damaged_in_transit', 'processing_loss', 'counting_error'],
      required: true,
    },
    discrepancyQuantity: { type: Number, required: true },
    authorizedAdjustmentQuantity: { type: Number, default: 0 },
    resolutionReason: { type: String, required: true },
    responsibleStaffId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    deadline: { type: Date },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open',
      index: true,
    },
    investigationNotes: { type: String },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export const ReconciliationResolution = mongoose.model<IReconciliationResolution>(
  'ReconciliationResolution',
  ReconciliationResolutionSchema
);
