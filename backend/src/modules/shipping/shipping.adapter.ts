import type { IOrder } from "../orders/order.model.js";

export interface ServiceabilityResult {
  serviceable: boolean;
  pincode: string;
  estimatedDays?: number;
  reason?: string;
}

export interface CreateShipmentResult {
  provider: string;
  providerShipmentId: string;
  carrierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
}

export interface TrackingEvent {
  status: string;
  location?: string;
  description?: string;
  at: Date;
}

export interface TrackingResult {
  trackingNumber: string;
  status: string;
  events: TrackingEvent[];
}

export interface CancelShipmentResult {
  cancelled: boolean;
  providerShipmentId: string;
  reason?: string;
}

export interface ShippingAdapter {
  readonly providerName: string;
  checkServiceability(pincode: string): Promise<ServiceabilityResult>;
  createShipment(
    order: Pick<IOrder, "_id" | "orderNumber" | "shippingAddress">,
    options?: { carrierName?: string; trackingNumber?: string; trackingUrl?: string },
  ): Promise<CreateShipmentResult>;
  getTracking(trackingNumber: string): Promise<TrackingResult>;
  cancelShipment(providerRef: string): Promise<CancelShipmentResult>;
}
