import mongoose from "mongoose";
import { Router } from "express";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { hasPermission } from "../../middleware/rbac.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { OrderModel, type IOrder } from "../orders/order.model.js";
import { ShipmentModel, type IShipment } from "./shipment.model.js";

export const shipmentRouter = Router();

shipmentRouter.use(requireAuth);

shipmentRouter.get("/:id/shipment", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_ORDER_ID", "Invalid order ID.");
    }

    const authUser = res.locals.authUser as AuthUser;
    const order = await OrderModel.findById(req.params.id).lean<IOrder | null>();
    if (!order) {
      throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");
    }

    const canManageShipping =
      hasPermission(authUser.role, "business.shipping.manage", authUser.permissions) ||
      hasPermission(authUser.role, "business.orders.read", authUser.permissions);

    if (!canManageShipping && order.userId !== authUser.userId) {
      throw new ApiError(403, "FORBIDDEN", "You do not have access to this shipment.");
    }

    const shipment = await ShipmentModel.findOne({ orderId: order._id })
      .sort({ createdAt: -1 })
      .lean<IShipment | null>();

    if (!shipment) {
      throw new ApiError(404, "SHIPMENT_NOT_FOUND", "No shipment found for this order.");
    }

    sendSuccess(res, shipment);
  } catch (err) {
    next(err);
  }
});
