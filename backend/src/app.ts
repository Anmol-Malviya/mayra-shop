import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { allowedOrigins } from "./config/env.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { productRouter } from "./modules/products/product.routes.js";
import { adminProductRouter } from "./modules/products/admin.product.routes.js";
import { categoryRouter } from "./modules/categories/category.routes.js";
import { collectionRouter } from "./modules/collections/collection.routes.js";
import { uploadRouter } from "./modules/uploads/upload.routes.js";
import { cartRouter } from "./modules/cart/cart.routes.js";
import { wishlistRouter } from "./modules/wishlist/wishlist.routes.js";
import { paymentRouter } from "./modules/payments/payment.routes.js";
import { handleRazorpayWebhook } from "./modules/payments/webhook.handler.js";
import { orderRouter } from "./modules/orders/order.routes.js";
import { addressRouter } from "./modules/addresses/address.routes.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(requestIdMiddleware);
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
    }),
  );

  // Register Razorpay webhook with raw body BEFORE global express.json()
  app.post(
    "/api/v1/payments/webhook",
    express.raw({ type: "application/json", limit: "1mb" }),
    handleRazorpayWebhook,
  );

  app.use(express.json({ limit: "1mb" }));

  app.use("/health", healthRouter);
  app.use("/api/v1/products", productRouter);
  app.use("/api/v1/admin/products", adminProductRouter);
  app.use("/api/v1/categories", categoryRouter);
  app.use("/api/v1/collections", collectionRouter);
  app.use("/api/v1/uploads", uploadRouter);
  app.use("/api/v1/cart", cartRouter);
  app.use("/api/v1/wishlist", wishlistRouter);
  app.use("/api/v1/orders", orderRouter);
  app.use("/api/v1/addresses", addressRouter);
  app.use("/api/v1/payments", paymentRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
