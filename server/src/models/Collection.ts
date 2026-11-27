import mongoose, { Schema, Document } from 'mongoose';

export type CollectionStatus = 
  | 'scheduled'
  | 'picked_up'
  | 'received_at_facility'
  | 'completed'
  | 'cancelled';

export interface ICollection extends Document {
  workspaceId: mongoose.Types.ObjectId;
  collectionNumber: string; // e.g. "COL-2026-0001"
  clientId: mongoose.Types.ObjectId;
  locationId: mongoose.Types.ObjectId;
  collectionDate: Date;
  pickupStaffId: mongoose.Types.ObjectId;
  vehicleReference?: string;
  expectedBagCount: number;
  actualBagCount: number;
  notes?: string;
  status: CollectionStatus;
  createdAt: Date;
  updatedAt: Date;
}

const CollectionSchema = new Schema<ICollection>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    collectionNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    locationId: { type: Schema.Types.ObjectId, ref: 'ClientLocation', required: true, index: true },
    collectionDate: { type: Date, default: Date.now },
    pickupStaffId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleReference: { type: String },
    expectedBagCount: { type: Number, required: true, min: 0 },
    actualBagCount: { type: Number, default: 0, min: 0 },
    notes: { type: String },
    status: {
      type: String,
      enum: ['scheduled', 'picked_up', 'received_at_facility', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
  },
  { timestamps: true }
);

export const Collection = mongoose.model<ICollection>('Collection', CollectionSchema);
