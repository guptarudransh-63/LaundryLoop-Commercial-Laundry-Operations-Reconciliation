import mongoose, { Schema, Document } from 'mongoose';

export type OrganizationType = 
  | 'hostel'
  | 'hotel'
  | 'hospital'
  | 'college'
  | 'restaurant'
  | 'corporate'
  | 'other';

export interface IClient extends Document {
  workspaceId: mongoose.Types.ObjectId;
  organizationName: string;
  clientCode: string; // e.g. "HST-001"
  organizationType: OrganizationType;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  billingAddress: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  gstin?: string;
  pricingPlanId?: mongoose.Types.ObjectId;
  billingFrequency: 'daily' | 'weekly' | 'biweekly' | 'monthly';
  paymentTermsDays: number; // e.g. 15, 30
  serviceNotes?: string;
  status: 'active' | 'inactive' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

const ClientSchema = new Schema<IClient>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    organizationName: { type: String, required: true, trim: true },
    clientCode: { type: String, required: true, trim: true, uppercase: true },
    organizationType: {
      type: String,
      required: true,
      enum: ['hostel', 'hotel', 'hospital', 'college', 'restaurant', 'corporate', 'other'],
      default: 'hostel',
    },
    contactPerson: { type: String, required: true },
    contactPhone: { type: String, required: true },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    billingAddress: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
    },
    gstin: { type: String, trim: true, uppercase: true },
    pricingPlanId: { type: Schema.Types.ObjectId, ref: 'PricingPlan', default: null },
    billingFrequency: {
      type: String,
      enum: ['daily', 'weekly', 'biweekly', 'monthly'],
      default: 'monthly',
    },
    paymentTermsDays: { type: Number, default: 30 },
    serviceNotes: { type: String },
    status: {
      type: String,
      enum: ['active', 'inactive', 'archived'],
      default: 'active',
      index: true,
    },
  },
  { timestamps: true }
);

ClientSchema.index({ workspaceId: 1, clientCode: 1 }, { unique: true });

export const Client = mongoose.model<IClient>('Client', ClientSchema);
