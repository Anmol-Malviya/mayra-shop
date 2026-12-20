# MAYRA ETHNIC — Testing Guide

## Unit Tests (Verified: `24/24` passed)
```bash
cd backend && npm test
```
Suites:
- `tests/core.test.ts` — RBAC permission matrix & order/payment/return state machines
- `tests/products.test.ts` — safe query builder, filtering, discount calc, variant availability
- `tests/phase3.test.ts` — pricing/GST, coupons, Indian PIN/phone regex, Razorpay HMAC verification
- `tests/remediation.test.ts` — inventory invariants & exact raw-body webhook verification
- `tests/phase3_2.test.ts` — integer paise conversion, provider payment reconciliation, out-of-order events
- `tests/phase3_4.test.ts` — SHA-256 idempotency hashing & strict variant resolution

## MongoDB Replica-Set Integration Tests
```bash
cd backend && RUN_INTEGRATION_TESTS=true npm test
```
Suite:
- `tests/integration/replica_set.test.ts` — concurrent reservation race on the last unit + idempotent exact-once release against live MongoDB Atlas.

## Playwright E2E
Not yet installed/configured; pending Razorpay test-mode keys for full checkout-to-webhook E2E verification.


## Phase 5.2 — Variant-Level Inventory Engine Verification (2026-12-20)

- **Backend typecheck** (`npm run typecheck`): Passed (0 errors).
- **Backend build** (`npm run build`): Passed.
- **Backend unit tests** (`npm test`): 6 test files passed, **24 passed** (1 integration file skipped when `RUN_INTEGRATION_TESTS` is unset).
- **Live MongoDB Atlas replica-set integration tests** (`RUN_INTEGRATION_TESTS=true npx vitest run tests/integration/replica_set.test.ts`): **5/5 passed** (13.63s):
  - Concurrent reservation on variant with 1 available unit: exactly 1 fulfilled, 1 rejected; final variant `stock: 1`, `reservedQuantity: 0` after release; ledger contains exact `reserve` and `release` entries.
  - Wrong SKU rejected (`VARIANT_NOT_FOUND`) and inactive variant rejected (`VARIANT_INACTIVE`) with zero ledger entries and no fallback to product-level stock.
  - Transaction rollback verified for reservation, release, and confirmation; duplicate confirmation returns `false`; final variant `stock: 1`, `reservedQuantity: 0`; ledger contains exact `reserve` and `confirm` entries.
  - `expireReservationOnce` idempotency verified; order cancellation rollback verified; concurrent confirm vs release allows exactly 1 winner.
  - Non-variant product preserves product-level stock handling (`stock: 0`, `reservedQuantity: 0` after confirm).


## Phase 5.3 — Payment Reconciliation, Idempotency & CI Reliability (2026-12-20)

- **Backend typecheck** (`npm run typecheck`): Passed (0 errors).
- **Backend build** (`npm run build`): Passed.
- **Backend unit tests** (`npm test`): **7 files passed, 27 passed** (1 integration file skipped when `RUN_INTEGRATION_TESTS` is unset).
- **Live MongoDB Atlas replica-set integration tests** (`RUN_INTEGRATION_TESTS=true npx vitest run tests/integration/replica_set.test.ts`): **6/6 passed** (14.47s):
  - All 5 Phase 5.2 variant/transaction/ledger tests passed.
  - Reservation idempotency test passed: same key + same payload replays cleanly; same key with different SKU, quantity, or product throws `IDEMPOTENCY_KEY_MISMATCH` with no extra ledger entries.
- **Total verified tests**: **33/33 passed (0 failed, 0 skipped when integration flag enabled)**.
- **CI workflow** (`.github/workflows/ci.yml`): Added `backend-integration` job spinning up an isolated single-node `mongo:7` replica set (`rs0`) on port `27018` and running `typecheck`, unit tests, `replica_set.test.ts` with `RUN_INTEGRATION_TESTS=true`, and `build`.
- **Remaining blocker**: Live Razorpay API roundtrip tests still require valid `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` test keys.


## Phase 6 — Razorpay Checkout & Payment Experience (2026-12-20)

- **Frontend (`CheckoutClient.tsx`)**: Implemented dynamic Razorpay Checkout SDK loading, server-created order handoff (`POST /payments/create-order`), modal launch using server-provided `keyId`/`amount`/`currency`/`razorpayOrderId`, customer prefill, success verification via `POST /payments/verify`, authoritative order refresh via `GET /orders/:id`, failure/dismissal/pending UI states, **Retry Payment**, **Refresh Status**, and duplicate-submission guards.
- **Verification**:
  - Frontend `npm run typecheck` + `npm run build`: Passed (0 errors).
  - Backend `npm run typecheck` + `npm run build`: Passed (0 errors).
  - Backend unit tests: **27/27 passed** (1 integration file skipped without flag).
  - Live MongoDB Atlas replica-set integration tests (verified in Phase 5.3): **6/6 passed**.
- **Environment check**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (backend) and `NEXT_PUBLIC_RAZORPAY_KEY_ID` (frontend) are present in local env files. Interactive browser Razorpay modal payment completion remains to be executed manually in test mode.
