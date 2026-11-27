import mongoose, { Schema, Document } from 'mongoose';

export interface IItemCategory extends Document {
  workspaceId: mongoose.Types.ObjectId;
  code: string; // e.g. "PIL-COV", "BED-SHT"
  name: string; // e.g. "Pillow Cover", "Bedsheet"
  description?: string;
  defaultUnitPrice: number;
  unit: 'piece' | 'kg' | 'bag';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ItemCategorySchema = new Schema<IItemCategory>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String },
    defaultUnitPrice: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ['piece', 'kg', 'bag'], default: 'piece' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ItemCategorySchema.index({ workspaceId: 1, code: 1 }, { unique: true });

export const ItemCategory = mongoose.model<IItemCategory>('ItemCategory', ItemCategorySchema);
