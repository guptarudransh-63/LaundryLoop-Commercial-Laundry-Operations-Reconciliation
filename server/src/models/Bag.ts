import mongoose, { Schema, Document } from 'mongoose';

export type BagStatus = 'registered' | 'sorted' | 'in_batch' | 'completed';

export interface IBag extends Document {
  workspaceId: mongoose.Types.ObjectId;
  bagCode: string; // e.g. "BAG-2026-0001"
  qrCodeData: string; // Scannable reference token e.g. "LL:BAG:BAG-2026-0001"
  collectionId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  locationId: mongoose.Types.ObjectId;
  bagType: string; // e.g. "standard_canvas", "mesh_delicates", "hospital_biohazard"
  sealTagNumber?: string;
  intakeTimestamp: Date;
  status: BagStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BagSchema = new Schema<IBag>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    bagCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    qrCodeData: { type: String, required: true, unique: true },
    collectionId: { type: Schema.Types.ObjectId, ref: 'Collection', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    locationId: { type: Schema.Types.ObjectId, ref: 'ClientLocation', required: true, index: true },
    bagType: { type: String, default: 'standard_canvas' },
    sealTagNumber: { type: String },
    intakeTimestamp: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['registered', 'sorted', 'in_batch', 'completed'],
      default: 'registered',
      index: true,
    },
    notes: { type: String },
  },
  { timestamps: true }
);

export const Bag = mongoose.model<IBag>('Bag', BagSchema);
