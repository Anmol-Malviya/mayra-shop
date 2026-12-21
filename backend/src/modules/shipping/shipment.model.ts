import mongoose, { Schema, type Document } from "mongoose";

export type ShipmentStatus =
  | "pending"
  | "label_created"
  | "dispatched"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "rto";

export interface IShipmentEvent {
  status: string;
  location?: string;
  description?: string;
  at: Date;
}

export interface IShipment extends Document {
  orderId: mongoose.Types.ObjectId;
  provider: string;
  providerShipmentId?: string;
  carrierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  status: ShipmentStatus;
  dispatchedAt?: Date;
  deliveredAt?: Date;
  events: IShipmentEvent[];
  createdAt: Date;
  updatedAt: Date;
}

const shipmentEventSchema = new Schema<IShipmentEvent>(
  {
    status: { type: String, required: true, trim: true },
    location: { type: String, trim: true },
    description: { type: String, trim: true, maxlength: 300 },
    at: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const shipmentSchema = new Schema<IShipment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    provider: { type: String, default: "manual", required: true, trim: true },
    providerShipmentId: { type: String, trim: true },
    carrierName: { type: String, trim: true, maxlength: 120 },
    trackingNumber: { type: String, trim: true, maxlength: 120 },
    trackingUrl: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: [
        "pending",
        "label_created",
        "dispatched",
        "in_transit",
        "out_for_delivery",
        "delivered",
        "cancelled",
        "rto",
      ],
      default: "pending",
      required: true,
    },
    dispatchedAt: { type: Date },
    deliveredAt: { type: Date },
    events: { type: [shipmentEventSchema], default: [] },
  },
  { timestamps: true },
);

export const ShipmentModel: mongoose.Model<IShipment> =
  (mongoose.models.Shipment as mongoose.Model<IShipment>) ||
  mongoose.model<IShipment>("Shipment", shipmentSchema, "shipments");
