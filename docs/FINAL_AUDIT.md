# MAYRA ETHNIC — Final Repository Audit

## Completed & Verified
- **Architecture**: Clean modular monolith (`frontend/` Next.js 15 App Router + `backend/` Express/TypeScript).
- **Database**: MongoDB Atlas (`mayra_ethnic`) connected; replica set `atlas-dkxodi-shard-0` and `session.withTransaction()` rollback verified live.
- **Media**: Cloudinary (`lfnjcqf9`) live ping verified; server-signed upload endpoint implemented (`POST /api/v1/uploads/signature`).
- **Authentication & RBAC**: Clerk configured on frontend (`ClerkProvider`, `clerkMiddleware`, `<SignedIn>`/`<SignedOut>`) and backend (`requireAuth` + deny-by-default RBAC matrix).
- **Backend Modules**: Products, Categories, Collections, Admin Product CRUD, Cart (populated + stock/variant revalidation + transactional merge), Wishlist, Saved Addresses (transactional default switching + delete fallback), Orders (idempotent + transactional + conditional cancellation), Coupons, Inventory Reservations & Ledger, Razorpay Payments (server orders, signature + provider fetch reconciliation, raw-body webhook + durable MongoDB dedup).
- **Frontend Pages**: `/`, `/shop`, `/shop/[slug]`, `/cart`, `/checkout`, `/account`, `/account/orders`, `/account/wishlist`, `/account/addresses`, `/admin/products*`, `/robots.txt`, `/sitemap.xml`.
- **Unit Tests**: `24/24` passed across 6 Vitest suites.

## Partially Complete / Blocked
- **Razorpay Test-Mode Roundtrip**: BLOCKED — requires `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `NEXT_PUBLIC_RAZORPAY_KEY_ID`.
- **Admin Dashboard**: Product CRUD foundation exists (`/admin/products*`); full `/admin/orders`, `/admin/inventory`, `/admin/payments`, `/admin/refunds`, `/admin/coupons`, `/admin/analytics`, and `/admin/seo/*` UI modules are not yet built.
- **Shipping, Invoices & Notifications**: Not yet implemented.
- **E2E / Playwright & Replica-Set Suite**: Dedicated automated integration/E2E suites are not yet wired into CI.


## Phase 5.2 Update — Variant-Level Inventory Engine

- **Inventory ledger**: Added `return_restock` movement type, `referenceId`, and unique partial index on `idempotencyKey` in `backend/src/modules/inventory/inventoryLedger.model.ts`.
- **Reservation service**: Updated `reserveStockAtomically`, `releaseReservationOnce`, `confirmReservationOnce`, and added `expireReservationOnce` in `backend/src/modules/inventory/reservation.service.ts` to enforce variant-level SKU matching, active checks, optimistic concurrency with `matchedCount`/`modifiedCount` validation, transactional sessions, and exact-once ledger recording. Product-level stock handling is preserved strictly for non-variant products.
- **Order & payment lifecycle**:
  - `order.routes.ts` passes transaction session and `actorId` to `reserveStockAtomically` and `releaseReservationOnce`.
  - `payment.routes.ts` confirms active reservations atomically inside the same MongoDB transaction as payment capture.
  - `webhook.handler.ts` confirms active reservations on `payment.captured` and releases them on `payment.failed` inside a MongoDB transaction.
- **Verification**: 24/24 unit tests passed, 5/5 live replica-set integration tests passed, typecheck and build passed.


## Phase 5.3 Update — Reconciliation, Idempotency & CI

- **Reservation idempotency**: `reserveStockAtomically` now compares `productId`, `variantSku`, `quantity`, and (when provided) `orderId` against any existing reservation with the same `idempotencyKey`, returning `409 IDEMPOTENCY_KEY_MISMATCH` on conflict.
- **Webhook provider reconciliation**: `webhook.handler.ts` validates required `entity.id` / `entity.order_id`, runs `reconcileProviderPayment` (order ID, integer paise amount, currency, status) on `payment.captured`, rejects cancelled orders and `PAYMENT_ID_MISMATCH`, and executes order + reservation updates atomically in one MongoDB transaction.
- **CI reliability**: Added `backend-integration` job in `.github/workflows/ci.yml` with isolated `mongo:7` replica set (`rs0`).
- **Verification**: 27 unit tests + 6 live replica-set integration tests (**33/33 passed**).


## Phase 6 Update — Razorpay Checkout & Payment Experience

- Full customer payment UX implemented in `frontend/src/components/checkout/CheckoutClient.tsx` with no simulated payments and no reliance on frontend-submitted amounts.
- Never displays payment success from the Razorpay frontend callback alone: always verifies server-side via `POST /payments/verify` and refreshes order state from `GET /orders/:id`.
- Frontend and backend typecheck/build clean; 27 unit tests passing (+ 6 replica-set integration tests verified in Phase 5.3).
