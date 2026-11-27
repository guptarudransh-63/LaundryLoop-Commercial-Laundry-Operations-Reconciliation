import mongoose, { Schema, Document } from 'mongoose';

export type ReconciliationOutcomeStatus = 
  | 'matched'
  | 'pending_processing'
  | 'pending_rewash'
  | 'pending_dispatch'
  | 'in_transit'
  | 'pending_client_confirmation'
  | 'mismatch'
  | 'damage_exception'
  | 'disputed'
  | 'resolved';

export interface IReconciliationItem extends Document {
  workspaceId: mongoose.Types.ObjectId;
  statementId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  receivedQty: number;
  allocatedProcessingQty: number;
  passedQty: number;
  rewashQty: number;
  damagedQty: number;
  eligibleDispatchQty: number;
  dispatchedQty: number;
  clientConfirmedQty: number;
  inTransitQty: number;
  disputedQty: number;
  mismatchQty: number;
  status: ReconciliationOutcomeStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ReconciliationItemSchema = new Schema<IReconciliationItem>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    statementId: { type: Schema.Types.ObjectId, ref: 'ReconciliationStatement', required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ItemCategory', required: true, index: true },
    receivedQty: { type: Number, default: 0 },
    allocatedProcessingQty: { type: Number, default: 0 },
    passedQty: { type: Number, default: 0 },
    rewashQty: { type: Number, default: 0 },
    damagedQty: { type: Number, default: 0 },
    eligibleDispatchQty: { type: Number, default: 0 },
    dispatchedQty: { type: Number, default: 0 },
    clientConfirmedQty: { type: Number, default: 0 },
    inTransitQty: { type: Number, default: 0 },
    disputedQty: { type: Number, default: 0 },
    mismatchQty: { type: Number, default: 0 },
    status: {
      type: String,
      enum: [
        'matched',
        'pending_processing',
        'pending_rewash',
        'pending_dispatch',
        'in_transit',
        'pending_client_confirmation',
        'mismatch',
        'damage_exception',
        'disputed',
        'resolved',
      ],
      default: 'matched',
      index: true,
    },
  },
  { timestamps: true }
);

export const ReconciliationItem = mongoose.model<IReconciliationItem>(
  'ReconciliationItem',
  ReconciliationItemSchema
);
