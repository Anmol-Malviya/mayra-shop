import crypto from "node:crypto";
import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { recordSecurityEvent } from "../security/security.service.js";
import { WebhookEventModel } from "../payments/webhookEvent.model.js";
import { sendError, sendSuccess } from "../../utils/response.js";
import { UserModel } from "./user.model.js";
import { AdminUserModel } from "./adminUser.model.js";

const WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

export function verifyClerkWebhookSignature(
  rawBody: Buffer,
  svixId: string,
  svixTimestamp: string,
  svixSignature: string,
  secret: string,
): boolean {
  if (!svixId || !svixTimestamp || !svixSignature || !secret) {
    return false;
  }

  const ts = Number(svixTimestamp);
  if (!Number.isFinite(ts)) {
    return false;
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > WEBHOOK_TOLERANCE_SECONDS) {
    return false;
  }

  const secretBytes = secret.startsWith("whsec_")
    ? Buffer.from(secret.slice(6), "base64")
    : Buffer.from(secret, "base64");

  const signedContent = `${svixId}.${svixTimestamp}.${rawBody.toString("utf8")}`;
  const expectedSig = crypto
    .createHmac("sha256", secretBytes)
    .update(signedContent)
    .digest("base64");

  const expectedBuf = Buffer.from(expectedSig, "utf8");
  const candidates = svixSignature.split(" ");

  for (const candidate of candidates) {
    const [version, sig] = candidate.split(",", 2);
    if (version !== "v1" || !sig) continue;
    const sigBuf = Buffer.from(sig, "utf8");
    if (sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return true;
    }
  }

  return false;
}

interface ClerkEmailAddress {
  id: string;
  email_address: string;
}

interface ClerkPhoneNumber {
  id: string;
  phone_number: string;
}

interface ClerkUserPayload {
  id?: string;
  first_name?: string | null;
  last_name?: string | null;
  image_url?: string | null;
  email_addresses?: ClerkEmailAddress[];
  primary_email_address_id?: string | null;
  phone_numbers?: ClerkPhoneNumber[];
  primary_phone_number_id?: string | null;
  banned?: boolean;
  locked?: boolean;
}

function extractPrimaryEmail(data: ClerkUserPayload): string {
  const emails = data.email_addresses ?? [];
  const primary = emails.find((e) => e.id === data.primary_email_address_id) ?? emails[0];
  return (primary?.email_address ?? "").toLowerCase().trim();
}

function extractPrimaryPhone(data: ClerkUserPayload): string | undefined {
  const phones = data.phone_numbers ?? [];
  const primary = phones.find((p) => p.id === data.primary_phone_number_id) ?? phones[0];
  return primary?.phone_number?.trim() || undefined;
}

function extractName(data: ClerkUserPayload): string | undefined {
  const full = [data.first_name, data.last_name].filter(Boolean).join(" ").trim();
  return full || undefined;
}

export async function handleClerkWebhook(req: Request, res: Response): Promise<void> {
  if (!env.CLERK_WEBHOOK_SECRET) {
    sendError(res, 503, "WEBHOOK_NOT_CONFIGURED", "Clerk webhook secret is not configured.");
    return;
  }

  const rawBody = req.body;
  if (!Buffer.isBuffer(rawBody)) {
    sendError(res, 400, "INVALID_BODY", "Expected raw request body buffer.");
    return;
  }

  const svixId = req.header("svix-id") ?? "";
  const svixTimestamp = req.header("svix-timestamp") ?? "";
  const svixSignature = req.header("svix-signature") ?? "";

  if (
    !verifyClerkWebhookSignature(
      rawBody,
      svixId,
      svixTimestamp,
      svixSignature,
      env.CLERK_WEBHOOK_SECRET,
    )
  ) {
    sendError(res, 400, "INVALID_WEBHOOK_SIGNATURE", "Invalid Clerk webhook signature.");
    recordSecurityEvent({
      category: "invalid_webhook_signature",
      severity: "HIGH",
      requestId: res.locals.requestId as string | undefined,
      resource: req.originalUrl,
      metadata: { provider: "clerk" },
    });
    return;
  }

  let event: { type?: string; data?: ClerkUserPayload };
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    sendError(res, 400, "INVALID_JSON", "Malformed webhook JSON payload.");
    return;
  }

  const eventType = event.type ?? "";
  const data = event.data ?? {};
  const clerkUserId = data.id?.trim();

  if (!clerkUserId) {
    sendError(res, 400, "INVALID_PAYLOAD", "Webhook event is missing user id.");
    return;
  }

  const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
  if (svixId) {
    try {
      await WebhookEventModel.create({
        provider: "clerk",
        eventId: svixId,
        eventType,
        status: "processing",
        payloadHash,
        attempts: 1,
        leaseExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
      });
    } catch (err) {
      const code = (err as { code?: number })?.code;
      if (code === 11000) {
        const existing = await WebhookEventModel.findOne({ provider: "clerk", eventId: svixId })
          .select("status")
          .lean<{ status: string } | null>();
        if (existing?.status === "processed") {
          sendSuccess(res, { received: true, duplicate: true, eventId: svixId });
          return;
        }
        sendSuccess(res, { received: true, status: existing?.status ?? "processing", eventId: svixId });
        return;
      }
      logger.error({ err, eventType, eventId: svixId }, "Failed to record Clerk webhook event");
      sendError(res, 500, "WEBHOOK_PROCESSING_ERROR", "Failed to record webhook event.");
      return;
    }
  }

  try {
    if (eventType === "user.created" || eventType === "user.updated") {
      const email = extractPrimaryEmail(data);
      const phone = extractPrimaryPhone(data);
      const name = extractName(data);
      const avatar = data.image_url?.trim() || undefined;

      const updateFields: Record<string, unknown> = {
        clerkUserId,
        ...(email ? { email } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(name !== undefined ? { name } : {}),
        ...(avatar !== undefined ? { avatar } : {}),
      };

      if (data.banned || data.locked) {
        updateFields.status = "suspended";
      }

      await UserModel.findOneAndUpdate(
        { clerkUserId },
        {
          $set: updateFields,
          $setOnInsert: {
            ...(updateFields.status ? {} : { status: "active" }),
            ...(email ? {} : { email: `${clerkUserId}@placeholder.local` }),
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );

      if (email) {
        await AdminUserModel.updateOne(
          { clerkUserId },
          {
            $set: {
              email,
              ...(data.banned || data.locked ? { status: "suspended" } : {}),
            },
          },
        );
      }
    } else if (eventType === "user.deleted") {
      await Promise.all([
        UserModel.updateOne(
          { clerkUserId },
          { $set: { status: "deleted", deletedAt: new Date() } },
        ),
        AdminUserModel.updateOne(
          { clerkUserId },
          { $set: { status: "deactivated" } },
        ),
      ]);
    }

    if (svixId) {
      await WebhookEventModel.updateOne(
        { provider: "clerk", eventId: svixId },
        { $set: { status: "processed", processedAt: new Date() }, $unset: { leaseExpiresAt: 1 } },
      );
    }

    sendSuccess(res, { received: true, type: eventType, eventId: svixId });
  } catch (err) {
    if (svixId) {
      const msg = err instanceof Error ? err.message : "Processing failed";
      await WebhookEventModel.updateOne(
        { provider: "clerk", eventId: svixId },
        { $set: { status: "failed", errorMessage: msg.slice(0, 500) }, $unset: { leaseExpiresAt: 1 } },
      ).catch(() => undefined);
    }
    logger.error({ err, eventType, eventId: svixId }, "Failed to process Clerk webhook");
    sendError(res, 500, "WEBHOOK_PROCESSING_ERROR", "Failed to process Clerk webhook event.");
  }
}
