# MAYRA ETHNIC — Security Audit

## Verified Controls
- **No secrets in Git**: `.env` and `.env.local` are ignored by `.gitignore`; `.env.example` contains placeholders only.
- **HTTP Hardening**: Helmet, strict CORS allowlist, `x-powered-by` disabled, rate limiting, `1mb` JSON body limit, request ID correlation, Pino log redaction.
- **Auth & RBAC**: Server-side Clerk JWT verification (`requireAuth`); deny-by-default permission matrix (`requirePermission`).
- **Object-Level Ownership**: Orders, Addresses, Cart, Wishlist, and Payments verify `userId` server-side.
- **Price & Stock Authority**: Never trusts client-submitted prices, discounts, tax, or stock.
- **Payment & Webhook Security**: Timing-safe HMAC-SHA256 verification; raw request `Buffer` parsed **before** `express.json()`; durable MongoDB unique `eventId` dedup; `reconcileProviderPayment` & `canApplyPaymentEvent` prevent downgrades and mismatches.

## Action Required Before Production
- **Rotate secrets shared during development setup** in MongoDB Atlas, Cloudinary, and Clerk Dashboard before deploying to production.
- **Razorpay test keys**: Verify full payment + webhook roundtrip in test mode prior to enabling live payments.


## Phase 5.3 Security Update — Webhook & Idempotency Hardening

- Webhook `payment.captured` no longer trusts the event name alone: provider `order_id`, `id`, integer paise `amount`, `currency`, and `status` are verified via `reconcileProviderPayment` before mutating order or inventory state.
- Incomplete webhook payloads (`missing id/order_id`), cancelled-order captures, and mismatched `razorpayPaymentId` values are rejected and recorded as `failed` in `WebhookEventModel`.
- `reserveStockAtomically` prevents cross-product / cross-SKU / cross-quantity idempotency key reuse with `409 IDEMPOTENCY_KEY_MISMATCH`.
- CI runs replica-set integration tests against an isolated local `mongo:7` container with zero production credentials.


## Phase 6 Security Update — Razorpay Checkout

- Secret keys (`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) remain strictly backend-only; only `NEXT_PUBLIC_RAZORPAY_KEY_ID` is exposed to the browser.
- Frontend never sends payment amount or currency to the backend or Razorpay; both are computed and served by the backend.
- Order confirmation UI requires backend verification (`POST /payments/verify`) plus authoritative `GET /orders/:id` refresh.
