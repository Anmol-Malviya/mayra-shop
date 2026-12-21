# Incident Response Runbook — MAYRA ETHNIC (SRS v3.0)

## 1. Severity Levels & Escalation

| Severity | Definition | Response Target | Escalation |
| --- | --- | --- | --- |
| **SEV-1** | Critical outage, major security breach, or financial-integrity issue | Immediate (≤ 15 min) | Tech Lead, Ops Engineer, Security Admin, Business Owner |
| **SEV-2** | Major service disruption (checkout/payment/webhook down) | ≤ 30 min | Tech Lead, Ops Engineer, On-Call Senior Dev |
| **SEV-3** | Limited operational impact (degraded non-critical endpoint/job) | ≤ 4 hours | Assigned Engineer, Ops Engineer |
| **SEV-4** | Minor / informational | Next business day | Engineering backlog |

Track all incidents via:
- `POST /api/v1/operations/incidents` (`ops.incidents.manage`)
- `PATCH /api/v1/operations/incidents/:id` (appends timeline entry + writes `auditLogs`)

---

## 2. Webhook Replay Procedure

1. Inspect failed/stale webhook deliveries via `GET /api/v1/security/webhooks?status=failed`.
2. Verify the original event signature and payload were valid (never forge or edit verified provider payloads).
3. Re-deliver the event from the **Razorpay Dashboard → Webhooks** (or **Clerk Dashboard → Webhooks**).
4. The backend handler (`webhook.handler.ts`) automatically reclaims `failed` or stale `processing` (> 5 min) rows and processes idempotently without duplicating order confirmation or stock deduction.
5. Confirm `status: "processed"` in `webhookEvents` and verify the linked `payments` / `orders` records.

---

## 3. Manual Order, Payment & Refund Reconciliation

1. Inspect the full order snapshot and linked records via `GET /api/v1/admin/orders/:id` (`business.orders.read`).
2. Cross-check payment status in `GET /api/v1/admin/payments?orderId=<id>` (`business.payments.read`) against the Razorpay Dashboard.
3. For stuck refunds (`initiated` / `pending`), call:
   - `POST /api/v1/refunds/:id/reconcile` (`business.payments.refund`)
4. For unpaid orders whose reservations expired, trigger a tracked expiry sweep (`runReservationExpiryWorker()`), and verify results in `GET /api/v1/operations/jobs?jobName=reservation_expiry`.
5. Never alter `auditLogs`, `securityEvents`, or `inventoryLedgers` directly — all three are append-only.

---

## 4. Controlled Maintenance Mode

1. **Create window:** `POST /api/v1/operations/maintenance` (`ops.infrastructure.manage`) with `customerMessage`, `startAt`, `endAt`, and `affectedServices`.
2. **Approve window:** `POST /api/v1/operations/maintenance/:id/approve` (`ops.infrastructure.manage` or `eng.releases.manage`).
3. **Activate:** `POST /api/v1/operations/maintenance/:id/start` (`ops.infrastructure.manage`).
   - Mutating storefront requests immediately receive `503 MAINTENANCE_MODE` with `customerMessage`.
   - `/health*`, webhooks, `/api/v1/operations*`, `/api/v1/security*`, `/api/v1/developer*`, and requests with matching `x-maintenance-bypass` header continue passing through.
4. **Deactivate:** `POST /api/v1/operations/maintenance/:id/complete` (`ops.infrastructure.manage`).
5. Every state transition is automatically recorded in `auditLogs`.
