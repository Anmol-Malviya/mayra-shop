# Deployment Runbook & Go-Live Gate — MAYRA ETHNIC (SRS v3.0)

**Current Status:** `READY FOR STAGING` — production cutover remains **gated** on external credential rotation, Razorpay/Clerk live webhook roundtrips, Atlas backup/restore drill, and stakeholder sign-off.

## 1. Environment Variables (Render Backend)

| Variable | Required | Default / Notes |
| --- | --- | --- |
| `NODE_ENV` | Yes | `production` (disables `/api/v1/docs/openapi.yaml`) |
| `PORT` | Yes | `5000` (or Render-injected port) |
| `MONGODB_URI` | Yes | Atlas replica-set URI (least-privilege user, isolated env DB) |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key for server-side JWT verification |
| `CLERK_WEBHOOK_SECRET` | Yes | Svix signing secret for `POST /api/v1/webhooks/clerk` |
| `RAZORPAY_KEY_ID` | Yes | Test key on staging; live key only after sign-off |
| `RAZORPAY_KEY_SECRET` | Yes | Test secret on staging; live secret only after sign-off |
| `RAZORPAY_WEBHOOK_SECRET` | Yes | Raw-body HMAC secret for `POST /api/v1/webhooks/razorpay` |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `FRONTEND_URL` | Yes | Exact storefront origin |
| `CORS_ALLOWED_ORIGINS` | Yes | Comma-separated allowlist |
| `COD_ENABLED` | No | `false` (`BD-002` — keep disabled until approved) |
| `RETURN_WINDOW_DAYS` | No | `7` (`BD-006`) |
| `MAINTENANCE_BYPASS_TOKEN` | No | Optional secret header value for `x-maintenance-bypass` |
| `LOG_LEVEL` | No | `info` |

## 2. Build & Start Commands

- **Build:** `cd backend && npm ci && npm run build`
- **Start (API):** `cd backend && npm start` (`node dist/server.js`)
- **Background Workers:** Invoked via scheduled trigger/cron calling:
  - `runReservationExpiryWorker()` (`backend/src/modules/jobs/workers/reservationExpiry.worker.ts`)
  - `runNotificationWorker()` (`backend/src/modules/jobs/workers/notification.worker.ts`)

## 3. Database Index Verification

Before shifting traffic to a new release:

```powershell
cd backend
node scripts/check-indexes.mjs
```

Confirm `IXSCAN OK` (no `COLLSCAN`) on `orders`, `payments`, `inventoryreservations`, `inventoryledgers`, `auditLogs`, and `securityEvents`.

## 4. Health Checks & Smoke Test Checklist

- [ ] `GET /health` → `200` (`status: "ok"`, `database: "connected"`)
- [ ] `GET /health/live` → `200`
- [ ] `GET /health/ready` → `200` (returns `503` when DB is disconnected)
- [ ] `GET /api/v1/products` → `200` (published products only)
- [ ] `POST /api/v1/checkout/quote` → `200` (exact integer-paise breakdown)
- [ ] `GET /api/v1/admin/audit-logs` → `401` unauthenticated, `403` for `customer` / `developer`
- [ ] Razorpay test-mode checkout + webhook roundtrip verified
- [ ] Clerk webhook (`user.created` / `user.updated` / `user.deleted`) verified
- [ ] Run `node scripts/perf-check.mjs` against staging (see [GO_LIVE_VERIFICATION_CHECKLIST.md](./GO_LIVE_VERIFICATION_CHECKLIST.md))

## 5. Rollback Procedure

1. In Render, roll back the backend service to the previous healthy release image/commit.
2. In Vercel, promote the previous verified frontend deployment if the release included frontend changes.
3. Verify `GET /health/ready` returns `200` and confirm error rate stabilizes in `GET /api/v1/developer/api-metrics`.
4. Do **not** run destructive index/collection drops during rollback; record the rollback reference in `releases` (`POST /api/v1/developer/releases`).

## 6. Business Decisions Register (SRS §22)

| ID | Decision | Proposed Default / Current Code | Status |
| --- | --- | --- | --- |
| BD-001 | Guest checkout | Disabled until approved | Pending |
| BD-002 | Cash on Delivery (COD) | Disabled (`COD_ENABLED=false`) | Pending |
| BD-003/004 | Shipping provider & charges | Manual adapter (`ManualShippingAdapter`), ₹0 default | Pending |
| BD-005 | GST / tax configuration | Per-product `taxRate` (default `12%`) | Pending |
| BD-006/007 | Return window & cancel cutoff | `RETURN_WINDOW_DAYS=7`; cancel-request for paid orders | Pending |
| BD-008 | Reservation expiry TTL | `15` min (`reserveStockAtomically`) | Pending |
| BD-011 | Notification provider | `LogStubNotificationProvider` | Pending |
| BD-014 | Tax invoice requirements | Advisor confirmation required | Pending |
| BD-017 | Admin roles matrix | SRS v3.0 `business.*`, `eng.*`, `security.*`, `ops.*` | Pending |
| BD-018/019 | Backup retention & RPO/RTO | Target `24 h` / `8 h` | Pending |
| BD-021 | Audit / log retention | Append-only; retention policy TBD | Pending |
| BD-022 | Production release approval | `senior_dev` + `APPROVED` change request | Pending |
| BD-023 | Incident escalation | See [INCIDENT_RUNBOOK.md](./INCIDENT_RUNBOOK.md) | Pending |

## 7. Final Go-Live Sign-Off

| Role | Name | Approval | Date |
| --- | --- | --- | --- |
| Business Owner | TBD | Pending | TBD |
| Project Manager | TBD | Pending | TBD |
| Technical Lead | TBD | Pending | TBD |
| QA Lead | TBD | Pending | TBD |
| Security Reviewer | TBD | Pending | TBD |
