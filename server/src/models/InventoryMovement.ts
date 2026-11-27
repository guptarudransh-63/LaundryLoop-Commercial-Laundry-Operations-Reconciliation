import mongoose, { Schema, Document } from 'mongoose';

export type MovementType = 
  | 'INTAKE_RECEIVE'
  | 'BATCH_ALLOCATE'
  | 'BATCH_RELEASE'
  | 'QC_PASS'
  | 'QC_REWASH'
  | 'QC_DAMAGE'
  | 'QC_MISSING'
  | 'DISPATCH_ALLOCATE'
  | 'DISPATCH_DEPART'
  | 'CLIENT_CONFIRM'
  | 'CLIENT_DISPUTE'
  | 'COUNT_ADJUSTMENT'
  | 'RECONCILIATION_RESOLUTION';

export interface IInventoryMovement extends Document {
  workspaceId: mongoose.Types.ObjectId;
  movementType: MovementType;
  clientId: mongoose.Types.ObjectId;
  locationId?: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  quantity: number; // positive quantity involved
  sourceRefType: 'Collection' | 'Bag' | 'ProcessingBatch' | 'QualityInspection' | 'Dispatch' | 'DeliveryConfirmation';
  sourceRefId: string;
  notes?: string;
  performedBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const InventoryMovementSchema = new Schema<IInventoryMovement>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    movementType: {
      type: String,
      required: true,
      enum: [
        'INTAKE_RECEIVE',
        'BATCH_ALLOCATE',
        'BATCH_RELEASE',
        'QC_PASS',
        'QC_REWASH',
        'QC_DAMAGE',
        'QC_MISSING',
        'DISPATCH_ALLOCATE',
        'DISPATCH_DEPART',
        'CLIENT_CONFIRM',
        'CLIENT_DISPUTE',
        'COUNT_ADJUSTMENT',
        'RECONCILIATION_RESOLUTION',
      ],
      index: true,
    },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    locationId: { type: Schema.Types.ObjectId, ref: 'ClientLocation', default: null, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ItemCategory', required: true, index: true },
    quantity: { type: Number, required: true },
    sourceRefType: { type: String, required: true },
    sourceRefId: { type: String, required: true, index: true },
    notes: { type: String },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const InventoryMovement = mongoose.model<IInventoryMovement>(
  'InventoryMovement',
  InventoryMovementSchema
);
