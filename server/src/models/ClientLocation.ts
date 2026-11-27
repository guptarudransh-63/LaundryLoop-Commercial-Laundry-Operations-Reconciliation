import mongoose, { Schema, Document } from 'mongoose';

export interface IClientLocation extends Document {
  workspaceId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  locationName: string; // e.g. "Hostel Block A", "Main Hotel Wing"
  locationCode: string; // e.g. "BLK-A"
  address: string;
  contactPerson?: string;
  contactPhone?: string;
  notes?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ClientLocationSchema = new Schema<IClientLocation>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    locationName: { type: String, required: true, trim: true },
    locationCode: { type: String, required: true, uppercase: true, trim: true },
    address: { type: String, required: true },
    contactPerson: { type: String },
    contactPhone: { type: String },
    notes: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ClientLocationSchema.index({ clientId: 1, locationCode: 1 }, { unique: true });

export const ClientLocation = mongoose.model<IClientLocation>('ClientLocation', ClientLocationSchema);
