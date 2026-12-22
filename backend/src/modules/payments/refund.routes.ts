import mongoose from "mongoose";
import { Router } from "express";
import Razorpay from "razorpay";
import { z } from "zod";
import { env } from "../../config/env.js";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { hasPermission, requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { OrderModel } from "../orders/order.model.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { enqueueNotification } from "../notifications/notification.service.js";
import { PaymentModel, type IPayment } from "./payment.model.js";
import { RefundModel, type IRefund } from "./refund.model.js";

export const refundRouter = Router();

const createRefundSchema = z.object({
  body: z
    .object({
      paymentId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid paymentId"),
      amountMinor: z.number().int().positive(),
      reason: z.string().trim().min(3).max(500),
      returnRequestId: z
        .string()
        .refine((v) => mongoose.isValidObjectId(v), "Invalid returnRequestId")
        .optional(),
    })
    .strict(),
});

const listRefundsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  orderId: z.string().optional(),
  paymentId: z.string().optional(),
  status: z
    .enum(["pending", "initiated", "processed", "failed", "reconciliation_required"])
    .optional(),
});

async function computeActiveRefundedMinor(
  paymentId: mongoose.Types.ObjectId | string,
  session?: mongoose.ClientSession,
): Promise<number> {
  const query = RefundModel.find({
    paymentId,
    status: { $in: ["pending", "initiated", "processed", "reconciliation_required"] },
  }).select("amountMinor");
  if (session) query.session(session);
  const rows = await query.lean<Array<{ amountMinor: number }>>();
  return rows.reduce((sum, r) => sum + r.amountMinor, 0);
}

refundRouter.use(requireAuth);

refundRouter.get("/", async (req, res, next) => {
  try {
    const parsed = listRefundsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const authUser = res.locals.authUser as AuthUser;
    const canReadAny = hasPermission(authUser.role, "business.payments.read", authUser.permissions);
    const { page, limit, orderId, paymentId, status } = parsed.data;

    const filter: Record<string, unknown> = {};
    if (!canReadAny) {
      filter.userId = authUser.userId;
    }
    if (status) filter.status = status;
    if (orderId) {
      if (!mongoose.isValidObjectId(orderId)) {
        throw new ApiError(400, "INVALID_ORDER_ID", "Invalid orderId.");
      }
      filter.orderId = new mongoose.Types.ObjectId(orderId);
    }
    if (paymentId) {
      if (!mongoose.isValidObjectId(paymentId)) {
        throw new ApiError(400, "INVALID_PAYMENT_ID", "Invalid paymentId.");
      }
      filter.paymentId = new mongoose.Types.ObjectId(paymentId);
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      RefundModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      RefundModel.countDocuments(filter),
    ]);

    sendSuccess(res, items, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

refundRouter.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_REFUND_ID", "Invalid refund ID.");
    }
    const authUser = res.locals.authUser as AuthUser;
    const refund = await RefundModel.findById(req.params.id).lean<IRefund | null>();
    if (!refund) {
      throw new ApiError(404, "REFUND_NOT_FOUND", "Refund not found.");
    }
    const canReadAny = hasPermission(authUser.role, "business.payments.read", authUser.permissions);
    if (!canReadAny && refund.userId !== authUser.userId) {
      throw new ApiError(403, "FORBIDDEN", "You do not have access to this refund.");
    }
    sendSuccess(res, refund);
  } catch (err) {
    next(err);
  }
});

refundRouter.post(
  "/",
  requirePermission("business.payments.refund"),
  validate(createRefundSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const idemKey = (req.header("idempotency-key")?.trim() || req.header("x-idempotency-key")?.trim()) ?? "";
      if (!idemKey || idemKey.length < 8) {
        throw new ApiError(
          400,
          "IDEMPOTENCY_KEY_REQUIRED",
          "A client-provided Idempotency-Key header (min 8 chars) is required for refunds.",
        );
      }

      const existingRefund = await RefundModel.findOne({ idempotencyKey: idemKey }).lean<IRefund | null>();
      if (existingRefund) {
        sendSuccess(res, existingRefund, 200, { idempotentReplay: true });
        return;
      }

      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
        throw new ApiError(503, "RAZORPAY_NOT_CONFIGURED", "Razorpay credentials are not configured.");
      }

      const { paymentId, amountMinor, reason, returnRequestId } = req.body as {
        paymentId: string;
        amountMinor: number;
        reason: string;
        returnRequestId?: string;
      };

      let createdRefund!: IRefund;
      let targetPayment!: IPayment;
      let totalRefundedAfter = 0;

      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const payment = await PaymentModel.findById(paymentId).session(session).lean<IPayment | null>();
          if (!payment) {
            throw new ApiError(404, "PAYMENT_NOT_FOUND", "Payment not found.");
          }
          if (
            payment.status !== "captured" &&
            payment.status !== "partially_refunded" &&
            payment.status !== "disputed"
          ) {
            throw new ApiError(
              409,
              "PAYMENT_NOT_REFUNDABLE",
              `Payment in status '${payment.status}' cannot be refunded.`,
            );
          }
          if (!payment.providerPaymentId) {
            throw new ApiError(
              409,
              "MISSING_PROVIDER_PAYMENT_ID",
              "Payment does not have a provider payment reference.",
            );
          }

          const alreadyRefunded = await computeActiveRefundedMinor(payment._id as mongoose.Types.ObjectId, session);
          if (alreadyRefunded + amountMinor > payment.amountMinor) {
            throw new ApiError(
              422,
              "EXCESS_REFUND",
              `Refund amount exceeds remaining refundable balance (${payment.amountMinor - alreadyRefunded} paise).`,
            );
          }

          const [created] = await RefundModel.create(
            [
              {
                orderId: payment.orderId,
                paymentId: payment._id,
                userId: payment.userId,
                ...(returnRequestId
                  ? { returnRequestId: new mongoose.Types.ObjectId(returnRequestId) }
                  : {}),
                amountMinor,
                currency: payment.currency || "INR",
                reason,
                status: "pending",
                idempotencyKey: idemKey,
                initiatedBy: authUser.userId,
              },
            ],
            { session },
          );

          createdRefund = created;
          targetPayment = payment;
          totalRefundedAfter = alreadyRefunded + amountMinor;
        });
      } finally {
        await session.endSession();
      }

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "payment.refund.initiated",
        resource: `refund:${createdRefund._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          paymentId: String(targetPayment._id),
          orderId: String(targetPayment.orderId),
          amountMinor,
          currency: targetPayment.currency || "INR",
        },
        reason,
      });

      // Call Razorpay outside the DB transaction lock.
      const razorpay = new Razorpay({
        key_id: env.RAZORPAY_KEY_ID,
        key_secret: env.RAZORPAY_KEY_SECRET,
      });

      try {
        const rzpRefund = await razorpay.payments.refund(targetPayment.providerPaymentId!, {
          amount: amountMinor,
          notes: {
            refundId: String(createdRefund._id),
            orderId: String(targetPayment.orderId),
            reason: reason.slice(0, 200),
          },
        });

        const nextRefundStatus = rzpRefund.status === "processed" ? "processed" : "initiated";
        const nextPaymentStatus =
          totalRefundedAfter >= targetPayment.amountMinor ? "refunded" : "partially_refunded";

        const updatedRefund = await RefundModel.findByIdAndUpdate(
          createdRefund._id,
          {
            $set: {
              providerRefundId: rzpRefund.id,
              status: nextRefundStatus,
              ...(nextRefundStatus === "processed" ? { processedAt: new Date() } : {}),
            },
          },
          { new: true },
        ).lean<IRefund>();

        await Promise.all([
          PaymentModel.updateOne(
            { _id: targetPayment._id },
            { $set: { status: nextPaymentStatus } },
          ),
          OrderModel.updateOne(
            { _id: targetPayment.orderId },
            { $set: { paymentStatus: nextPaymentStatus } },
          ),
        ]);

        if (nextRefundStatus === "processed") {
          await enqueueNotification({
            userId: targetPayment.userId,
            type: "refund_processed",
            template: "refund_processed",
            dedupeKey: `refund_processed:${String(createdRefund._id)}`,
            payload: {
              orderId: String(targetPayment.orderId),
              refundId: String(createdRefund._id),
              amountMinor,
            },
          });
        }

        sendSuccess(res, updatedRefund ?? createdRefund, 201);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Razorpay refund call failed.";
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: unknown }).statusCode)
            : NaN;
        // 4xx provider rejections are definitive failures; timeouts/5xx/network errors are ambiguous
        // and MUST be reconciled before any retry to prevent duplicate refunds.
        const isDefinitiveRejection =
          Number.isFinite(statusCode) && statusCode >= 400 && statusCode < 500;
        const nextStatus = isDefinitiveRejection ? "failed" : "reconciliation_required";
        await RefundModel.findByIdAndUpdate(createdRefund._id, {
          $set: { status: nextStatus, failureMessage: message.slice(0, 500) },
        });
        throw new ApiError(
          502,
          isDefinitiveRejection ? "RAZORPAY_REFUND_FAILED" : "RAZORPAY_REFUND_RECONCILIATION_REQUIRED",
          isDefinitiveRejection
            ? "Failed to initiate refund with Razorpay."
            : "Refund outcome with Razorpay is ambiguous. Do not retry until reconciled.",
        );
      }
    } catch (err) {
      next(err);
    }
  },
);

refundRouter.post(
  "/:id/reconcile",
  requirePermission("business.payments.refund"),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_REFUND_ID", "Invalid refund ID.");
      }
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
        throw new ApiError(503, "RAZORPAY_NOT_CONFIGURED", "Razorpay credentials are not configured.");
      }

      const refund = await RefundModel.findById(req.params.id).lean<IRefund | null>();
      if (!refund) {
        throw new ApiError(404, "REFUND_NOT_FOUND", "Refund not found.");
      }
      if (!refund.providerRefundId) {
        throw new ApiError(409, "MISSING_PROVIDER_REFUND_ID", "Refund has no Razorpay refund reference yet.");
      }

      const razorpay = new Razorpay({
        key_id: env.RAZORPAY_KEY_ID,
        key_secret: env.RAZORPAY_KEY_SECRET,
      });

      const rzpRefund = await razorpay.refunds.fetch(refund.providerRefundId);
      const mappedStatus =
        rzpRefund.status === "processed"
          ? "processed"
          : rzpRefund.status === "failed"
            ? "failed"
            : "initiated";

      // Never regress a processed refund back to initiated/pending.
      const effectiveStatus = refund.status === "processed" ? "processed" : mappedStatus;

      const updatedRefund = await RefundModel.findByIdAndUpdate(
        refund._id,
        {
          $set: {
            status: effectiveStatus,
            ...(effectiveStatus === "processed" && !refund.processedAt
              ? { processedAt: new Date() }
              : {}),
          },
        },
        { new: true },
      ).lean<IRefund>();

      const payment = await PaymentModel.findById(refund.paymentId).lean<IPayment | null>();
      if (payment) {
        const activeTotal = await computeActiveRefundedMinor(payment._id as mongoose.Types.ObjectId);
        const nextPaymentStatus =
          activeTotal >= payment.amountMinor
            ? "refunded"
            : activeTotal > 0
              ? "partially_refunded"
              : "captured";

        await Promise.all([
          PaymentModel.updateOne({ _id: payment._id }, { $set: { status: nextPaymentStatus } }),
          OrderModel.updateOne({ _id: payment.orderId }, { $set: { paymentStatus: nextPaymentStatus } }),
        ]);
      }

      sendSuccess(res, updatedRefund ?? refund);
    } catch (err) {
      next(err);
    }
  },
);
