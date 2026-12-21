# Go-Live Verification Checklist (Phase 6 — Tasks 4 & 5)

## 1. Performance & Non-Functional Targets (SRS §15)

Run from `backend/` against staging:

```powershell
$env:BASE_URL="https://<staging-api-url>"
$env:AUTH_TOKEN="<valid-clerk-jwt-with-required-roles>"
node scripts/perf-check.mjs
```

| Endpoint | Target | Measured p95 | Status |
| --- | --- | --- | --- |
| `/health/live` & `/health/ready` | p95 ≤ 200 ms | TBD | Pending |
| Catalogue API reads (`GET /api/v1/products`) | p95 ≤ 500 ms | TBD | Pending |
| Normal writes (excl. external providers) | p95 ≤ 800 ms | TBD | Pending |
| Indexed audit log query (`GET /api/v1/admin/audit-logs`) | p95 ≤ 1000 ms | TBD | Pending |
| Developer / Security overview | p95 ≤ 2500 ms | TBD | Pending |

### MongoDB Index (`IXSCAN`) Check

```powershell
cd backend
node scripts/check-indexes.mjs
```

Confirm all listed collections (`orders`, `payments`, `inventoryreservations`, `inventoryledgers`, `auditLogs`, `securityEvents`) report `IXSCAN OK` and zero `COLLSCAN`.

---

## 2. Live External Integrations, Secrets & Backup/Restore

- [ ] **Rotate shared credentials:** Rotate any MongoDB Atlas DB password, Cloudinary API secret, Clerk secret/webhook keys, and Razorpay keys shared during setup.
- [ ] **Separate environments:** Verify isolated `development`, `staging`, and `production` databases, least-privilege DB users, restricted Atlas IP access lists, and separate Razorpay test vs. live keys.
- [ ] **Razorpay test-mode E2E roundtrip:** Execute real checkout in staging → verify order creation (`PENDING_PAYMENT`), signature verify (`CONFIRMED`), `payment.captured` webhook dedupe, `confirmReservationOnce`, ledger entry, and one partial refund.
- [ ] **Clerk webhook roundtrip:** Trigger test `user.created`, `user.updated`, and `user.deleted` events against `/api/v1/webhooks/clerk` on staging and verify `users` collection sync.
- [ ] **Atlas backup & restore drill:** Confirm automated backups are enabled, perform a test restore to a temporary cluster/DB, record restore duration against RPO (`24 h`) / RTO (`8 h`), and update backup metadata surfaced at `GET /api/v1/security/backup-status`.
