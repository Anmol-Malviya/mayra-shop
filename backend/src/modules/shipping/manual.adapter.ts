import crypto from "node:crypto";
import { indianPincodeRegex } from "../orders/pricing.js";
import type { IOrder } from "../orders/order.model.js";
import type {
  CancelShipmentResult,
  CreateShipmentResult,
  ServiceabilityResult,
  ShippingAdapter,
  TrackingResult,
} from "./shipping.adapter.js";

/**
 * Initial manual shipping adapter (BD-003).
 * Uses Indian pincode format validation and manual tracking entry until a courier provider is approved.
 */
export class ManualShippingAdapter implements ShippingAdapter {
  readonly providerName = "manual";

  async checkServiceability(pincode: string): Promise<ServiceabilityResult> {
    const trimmed = pincode.trim();
    const valid = indianPincodeRegex.test(trimmed);
    return {
      serviceable: valid,
      pincode: trimmed,
      ...(valid ? { estimatedDays: 5 } : { reason: "INVALID_PINCODE" }),
    };
  }

  async createShipment(
    order: Pick<IOrder, "_id" | "orderNumber" | "shippingAddress">,
    options?: { carrierName?: string; trackingNumber?: string; trackingUrl?: string },
  ): Promise<CreateShipmentResult> {
    const providerShipmentId = `MANUAL-${order.orderNumber}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    return {
      provider: this.providerName,
      providerShipmentId,
      carrierName: options?.carrierName,
      trackingNumber: options?.trackingNumber,
      trackingUrl: options?.trackingUrl,
    };
  }

  async getTracking(trackingNumber: string): Promise<TrackingResult> {
    return {
      trackingNumber,
      status: "in_transit",
      events: [],
    };
  }

  async cancelShipment(providerRef: string): Promise<CancelShipmentResult> {
    return {
      cancelled: true,
      providerShipmentId: providerRef,
      reason: "Manual shipment cancelled locally.",
    };
  }
}

export const defaultShippingAdapter: ShippingAdapter = new ManualShippingAdapter();
