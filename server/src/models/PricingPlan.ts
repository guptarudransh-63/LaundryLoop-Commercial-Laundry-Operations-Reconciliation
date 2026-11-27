import mongoose, { Schema, Document } from 'mongoose';

export interface ICategoryPricing {
  categoryId: mongoose.Types.ObjectId;
  unitPrice: number;
}

export interface IPricingPlan extends Document {
  workspaceId: mongoose.Types.ObjectId;
  clientId?: mongoose.Types.ObjectId; // null if workspace default template
  planName: string;
  categoryPrices: ICategoryPricing[];
  fixedMonthlyFee: number;
  minMonthlyBilling: number;
  taxPercent: number; // e.g. 18
  effectiveFrom: Date;
  effectiveTo?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CategoryPricingSchema = new Schema<ICategoryPricing>(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'ItemCategory', required: true },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const PricingPlanSchema = new Schema<IPricingPlan>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    planName: { type: String, required: true, trim: true },
    categoryPrices: [CategoryPricingSchema],
    fixedMonthlyFee: { type: Number, default: 0, min: 0 },
    minMonthlyBilling: { type: Number, default: 0, min: 0 },
    taxPercent: { type: Number, default: 18, min: 0 },
    effectiveFrom: { type: Date, default: Date.now },
    effectiveTo: { type: Date },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const PricingPlan = mongoose.model<IPricingPlan>('PricingPlan', PricingPlanSchema);
