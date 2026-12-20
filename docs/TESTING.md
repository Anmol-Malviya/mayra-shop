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
