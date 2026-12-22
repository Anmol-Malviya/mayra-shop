import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { allowedOrigins, env } from "./config/env.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { metricsMiddleware } from "./middleware/metrics.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { productRouter } from "./modules/products/product.routes.js";
import { adminProductRouter } from "./modules/products/admin.product.routes.js";
import { adminInventoryRouter } from "./modules/inventory/admin.inventory.routes.js";
import { categoryRouter } from "./modules/categories/category.routes.js";
import { adminCategoryRouter } from "./modules/categories/admin.category.routes.js";
import { collectionRouter } from "./modules/collections/collection.routes.js";
import { adminCollectionRouter } from "./modules/collections/admin.collection.routes.js";
import { cmsRouter } from "./modules/cms/cms.routes.js";
import { adminCmsRouter } from "./modules/cms/admin.cms.routes.js";
import { adminAnalyticsRouter } from "./modules/analytics/admin.analytics.routes.js";
import { adminAuditRouter } from "./modules/audit/admin.audit.routes.js";
import { developerRouter } from "./modules/developer/developer.routes.js";
import { securityRouter } from "./modules/security/security.routes.js";
import { recordSecurityEvent } from "./modules/security/security.service.js";
import { operationsRouter } from "./modules/operations/operations.routes.js";
import { maintenanceModeMiddleware } from "./modules/operations/maintenance.middleware.js";
import { uploadRouter } from "./modules/uploads/upload.routes.js";
import { cartRouter } from "./modules/cart/cart.routes.js";
import { wishlistRouter } from "./modules/wishlist/wishlist.routes.js";
import { paymentRouter } from "./modules/payments/payment.routes.js";
import { refundRouter } from "./modules/payments/refund.routes.js";
import { returnRouter } from "./modules/returns/return.routes.js";
import { shipmentRouter } from "./modules/shipping/shipment.routes.js";
import { adminShipmentRouter } from "./modules/shipping/admin.shipment.routes.js";
import { handleRazorpayWebhook } from "./modules/payments/webhook.handler.js";
import { orderRouter } from "./modules/orders/order.routes.js";
import { adminOrderRouter } from "./modules/orders/admin.order.routes.js";
import { addressRouter } from "./modules/addresses/address.routes.js";
import { adminUserRouter, userRouter } from "./modules/users/user.routes.js";
import { adminStaffRouter } from "./modules/users/admin.staff.routes.js";
import { handleClerkWebhook } from "./modules/users/clerk.webhook.js";
import { couponRouter } from "./modules/coupons/coupon.routes.js";
import { adminCouponRouter } from "./modules/coupons/admin.coupon.routes.js";
import { adminPaymentRouter } from "./modules/payments/admin.payment.routes.js";
import { adminReturnRouter } from "./modules/returns/admin.return.routes.js";
import { checkoutRouter } from "./modules/checkout/checkout.routes.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(requestIdMiddleware);
  app.use(metricsMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed by CORS"));
      },
      credentials: true,
    }),
  );

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res, _next, options) => {
        recordSecurityEvent({
          category: "rate_limit_violation",
          severity: "MEDIUM",
          requestId: res.locals.requestId as string | undefined,
          resource: req.originalUrl,
        });
        res.status(options.statusCode).json({
          success: false,
          error: {
            code: "RATE_LIMITED",
            message: "Too many requests, please try again later.",
            details: [],
          },
        });
      },
    }),
  );

  // Register webhooks with raw body BEFORE global express.json()
  app.post(
    "/api/v1/webhooks/razorpay",
    express.raw({ type: "application/json", limit: "1mb" }),
    handleRazorpayWebhook,
  );
  // Legacy path alias kept for existing Razorpay dashboard/frontend compatibility
  app.post(
    "/api/v1/payments/webhook",
    express.raw({ type: "application/json", limit: "1mb" }),
    handleRazorpayWebhook,
  );
  app.post(
    "/api/v1/webhooks/clerk",
    express.raw({ type: "application/json", limit: "1mb" }),
    handleClerkWebhook,
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(maintenanceModeMiddleware);

  app.use("/health", healthRouter);
  if (env.NODE_ENV !== "production") {
    app.get("/api/v1/docs/openapi.yaml", (_req, res) => {
      res.sendFile(path.resolve(process.cwd(), "openapi", "openapi.yaml"));
    });
  }
  app.use("/api/v1/users", userRouter);
  app.use("/api/v1/admin/users", adminUserRouter);
  app.use("/api/v1/admin/staff", adminStaffRouter);
  app.use("/api/v1/products", productRouter);
  app.use("/api/v1/admin/products", adminProductRouter);
  app.use("/api/v1/admin/inventory", adminInventoryRouter);
  app.use("/api/v1/categories", categoryRouter);
  app.use("/api/v1/admin/categories", adminCategoryRouter);
  app.use("/api/v1/collections", collectionRouter);
  app.use("/api/v1/admin/collections", adminCollectionRouter);
  app.use("/api/v1", cmsRouter);
  app.use("/api/v1/admin", adminCmsRouter);
  app.use("/api/v1/uploads", uploadRouter);
  app.use("/api/v1/cart", cartRouter);
  app.use("/api/v1/coupons", couponRouter);
  app.use("/api/v1/checkout", checkoutRouter);
  app.use("/api/v1/wishlist", wishlistRouter);
  app.use("/api/v1/orders", orderRouter);
  app.use("/api/v1/orders", shipmentRouter);
  app.use("/api/v1/admin/orders", adminOrderRouter);
  app.use("/api/v1/admin/shipments", adminShipmentRouter);
  app.use("/api/v1/admin/coupons", adminCouponRouter);
  app.use("/api/v1/admin/payments", adminPaymentRouter);
  app.use("/api/v1/admin/returns", adminReturnRouter);
  app.use("/api/v1/admin/analytics", adminAnalyticsRouter);
  app.use("/api/v1/admin/audit-logs", adminAuditRouter);
  app.use("/api/v1/developer", developerRouter);
  app.use("/api/v1/security", securityRouter);
  app.use("/api/v1/operations", operationsRouter);
  app.use("/api/v1/addresses", addressRouter);
  app.use("/api/v1/payments", paymentRouter);
  app.use("/api/v1/refunds", refundRouter);
  app.use("/api/v1/returns", returnRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
