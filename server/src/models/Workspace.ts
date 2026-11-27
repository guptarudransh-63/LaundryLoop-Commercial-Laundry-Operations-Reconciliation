import mongoose, { Schema, Document } from 'mongoose';

export interface IWorkspace extends Document {
  name: string;
  code: string;
  address?: string;
  phone?: string;
  email?: string;
  settings: {
    currency: string;
    defaultGstPercent: number;
    allowPartialDeliveries: boolean;
    requireClientSignature: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const WorkspaceSchema = new Schema<IWorkspace>(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    address: { type: String },
    phone: { type: String },
    email: { type: String },
    settings: {
      currency: { type: String, default: 'INR' },
      defaultGstPercent: { type: Number, default: 18 },
      allowPartialDeliveries: { type: Boolean, default: true },
      requireClientSignature: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

export const Workspace = mongoose.model<IWorkspace>('Workspace', WorkspaceSchema);
