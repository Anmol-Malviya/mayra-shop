# Phase 3.6.3 — External Infrastructure Verification & Production Sign-Off Report

**Branch:** `fix/phase-3.6.3-production-signoff` (based on `fix/phase-3.6.2-release-certification`)  
**Final Verdict:** **CONDITIONALLY PRODUCTION READY**

## 1. Verification Status

| Area | Status | Evidence |
|---|---|---|
| GitHub Actions runs | **BLOCKED (LOCAL)** | `gh` CLI is not installed locally. Verify latest workflow runs directly at `https://github.com/Anmol-Malviya/mayra-shop/actions`. |
| MongoDB replica-set (`rs0`) integration | **BLOCKED (LOCAL)** | `docker` and `mongod` are not installed locally; `tests/integration/replica_set.test.ts` (6 tests) must be verified via the CI `backend-integration` job. |
| Webhook index migration (staging) | **BLOCKED (LOCAL)** | `backend/scripts/migrate_webhook_indexes.ts` is ready (dry-run default, duplicate check, conditional legacy `eventId_1` drop). Run against staging before production. |
| Dependency security advisories | **BLOCKED** | Backend: 11 advisories (`mongoose@9`, `mongodb`, `tinypool`/`vitest@5`, `zod@4`). Frontend: 3 advisories (`postcss`/`next@16`, `zod@4`). CI gate is now strict (no `continue-on-error: true`). |
| External backup & restore test | **NOT VERIFIED** | Requires isolated MongoDB Atlas/provider snapshot restore verification. |
| Required env variable names | **PASS (SCHEMA)** | Verified from `.env.example` (no secret values exposed). |
| Staging smoke tests | **NOT VERIFIED** | No staging URL/credentials provided in this environment. |

## 2. Required Environment Variables (Names Only)

**Backend (`backend/.env.example`):**
`NODE_ENV`, `PORT`, `MONGODB_URI`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `LOG_LEVEL`

**Frontend (`frontend/.env.example`):**
`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`

## 3. Production Deployment Runbook

1. Confirm all GitHub Actions jobs (`security`, `backend`, `backend-integration`, `frontend`) pass on the release commit.
2. Verify an external MongoDB backup exists and passes an isolated restore test.
3. Run webhook migration dry-run against target DB: `MONGODB_URI=<uri> npx tsx backend/scripts/migrate_webhook_indexes.ts`.
4. Only if `duplicatePairs` is empty, apply: `MONGODB_URI=<uri> npx tsx backend/scripts/migrate_webhook_indexes.ts --apply`.
5. Confirm `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_SITE_URL` are set to production HTTPS origins (never localhost).
6. Deploy backend, verify `/health/ready`, then deploy frontend.
7. Execute staging/post-deploy smoke tests (catalogue, auth, cart, wishlist, sandbox checkout, orders, admin RBAC, webhooks, refund reconciliation).
