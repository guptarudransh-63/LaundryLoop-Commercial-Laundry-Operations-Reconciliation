import mongoose, { Schema, Document } from 'mongoose';

export type DispatchStatus = 
  | 'preparing'
  | 'ready_for_dispatch'
  | 'dispatched'
  | 'delivered'
  | 'partially_delivered'
  | 'delivery_disputed'
  | 'cancelled';

export interface IDispatch extends Document {
  workspaceId: mongoose.Types.ObjectId;
  dispatchNumber: string; // e.g. "DSP-2026-0001"
  clientId: mongoose.Types.ObjectId;
  locationId: mongoose.Types.ObjectId;
  dispatchDate: Date;
  deliveryStaffId: mongoose.Types.ObjectId;
  vehicleReference?: string;
  totalQuantity: number;
  status: DispatchStatus;
  deliveryNotes?: string;
  departedAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DispatchSchema = new Schema<IDispatch>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    dispatchNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    locationId: { type: Schema.Types.ObjectId, ref: 'ClientLocation', required: true, index: true },
    dispatchDate: { type: Date, default: Date.now },
    deliveryStaffId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleReference: { type: String },
    totalQuantity: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: [
        'preparing',
        'ready_for_dispatch',
        'dispatched',
        'delivered',
        'partially_delivered',
        'delivery_disputed',
        'cancelled',
      ],
      default: 'preparing',
      index: true,
    },
    deliveryNotes: { type: String },
    departedAt: { type: Date },
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

export const Dispatch = mongoose.model<IDispatch>('Dispatch', DispatchSchema);
