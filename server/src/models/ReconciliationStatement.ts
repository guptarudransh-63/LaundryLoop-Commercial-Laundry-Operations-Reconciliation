import mongoose, { Schema, Document } from 'mongoose';

export type StatementStatus = 'draft' | 'generated' | 'under_investigation' | 'resolved';

export interface IReconciliationStatement extends Document {
  workspaceId: mongoose.Types.ObjectId;
  statementNumber: string; // e.g. "REC-2026-0001"
  clientId: mongoose.Types.ObjectId;
  locationId?: mongoose.Types.ObjectId;
  periodStart: Date;
  periodEnd: Date;
  summaryTotals: {
    received: number;
    processing: number;
    passed: number;
    rewash: number;
    damaged: number;
    missing: number;
    dispatched: number;
    confirmed: number;
    inTransit: number;
    disputed: number;
    unresolvedVariance: number;
  };
  status: StatementStatus;
  generatedBy: mongoose.Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReconciliationStatementSchema = new Schema<IReconciliationStatement>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    statementNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    locationId: { type: Schema.Types.ObjectId, ref: 'ClientLocation', default: null },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    summaryTotals: {
      received: { type: Number, default: 0 },
      processing: { type: Number, default: 0 },
      passed: { type: Number, default: 0 },
      rewash: { type: Number, default: 0 },
      damaged: { type: Number, default: 0 },
      missing: { type: Number, default: 0 },
      dispatched: { type: Number, default: 0 },
      confirmed: { type: Number, default: 0 },
      inTransit: { type: Number, default: 0 },
      disputed: { type: Number, default: 0 },
      unresolvedVariance: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ['draft', 'generated', 'under_investigation', 'resolved'],
      default: 'generated',
      index: true,
    },
    generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    notes: { type: String },
  },
  { timestamps: true }
);

export const ReconciliationStatement = mongoose.model<IReconciliationStatement>(
  'ReconciliationStatement',
  ReconciliationStatementSchema
);
