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
