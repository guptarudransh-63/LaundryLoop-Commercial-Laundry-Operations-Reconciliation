import mongoose, { Schema, Document } from 'mongoose';

export type ConfirmationStatus = 'fully_accepted' | 'partial_receipt' | 'disputed';

export interface IDeliveryConfirmation extends Document {
  workspaceId: mongoose.Types.ObjectId;
  dispatchId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  locationId: mongoose.Types.ObjectId;
  confirmedByUserId?: mongoose.Types.ObjectId; // if recorded through client portal
  receiverName: string; // e.g. "Hostel Warden Anand"
  receiverRole: string; // e.g. "Facility Warden", "HK Supervisor"
  confirmationTimestamp: Date;
  itemsSent: number;
  itemsReceivedAccepted: number;
  itemsMissing: number;
  itemsDamaged: number;
  disputedQuantity: number;
  status: ConfirmationStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DeliveryConfirmationSchema = new Schema<IDeliveryConfirmation>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    dispatchId: { type: Schema.Types.ObjectId, ref: 'Dispatch', required: true, unique: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    locationId: { type: Schema.Types.ObjectId, ref: 'ClientLocation', required: true, index: true },
    confirmedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    receiverName: { type: String, required: true },
    receiverRole: { type: String, required: true },
    confirmationTimestamp: { type: Date, default: Date.now },
    itemsSent: { type: Number, required: true, min: 0 },
    itemsReceivedAccepted: { type: Number, required: true, min: 0 },
    itemsMissing: { type: Number, default: 0, min: 0 },
    itemsDamaged: { type: Number, default: 0, min: 0 },
    disputedQuantity: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['fully_accepted', 'partial_receipt', 'disputed'],
      default: 'fully_accepted',
      index: true,
    },
    notes: { type: String },
  },
  { timestamps: true }
);

export const DeliveryConfirmation = mongoose.model<IDeliveryConfirmation>(
  'DeliveryConfirmation',
  DeliveryConfirmationSchema
);
