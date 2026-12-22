# Phase 3.6 — Enterprise Security, Financial Integrity & Production Reliability Report

**Branch:** `fix/phase-3.6-enterprise-hardening` (based on `main`)  
**Status:** Verified local hardening complete; live MongoDB replica-set integration suite and production credential checks remain `BLOCKED` pending infrastructure/credentials.

## A. Executive Summary

All confirmed high-severity authorization, financial-integrity, webhook-deduplication, return/inventory atomicity, maintenance-bypass, backup-status truthfulness, frontend API configuration, and sitemap pagination issues discovered in Phase 0 have been remediated without altering existing architecture or breaking existing API contracts.

## B. Findings Register

| ID | Severity | File | Root Cause & Remediation |
|---|---|---|---|
| SEC-001 | High | `backend/src/middleware/rbac.ts` | `hasPermission()` allowed explicit permissions to bypass role-domain isolation (and did not guard unknown roles). Added `isPermissionAllowedForRole()` and `VALID_ROLES` default-deny check. |
| SEC-002 | Critical | `backend/src/modules/users/admin.staff.routes.ts` | Any `business.staff.manage` actor could assign/modify `super_admin` and technical/security roles, self-escalate, or remove/demote the last active `super_admin`. Added `assertRoleAssignmentAuthorized()`, self-escalation prevention, and `assertNotLastActiveSuperAdmin()`. |
| PAY-001 | High | `backend/src/modules/payments/refund.model.ts`, `backend/src/modules/payments/refund.routes.ts` | Ambiguous Razorpay errors (timeouts/5xx) were marked `failed`, permitting duplicate refund retries. Added `reconciliation_required` state, included it in `computeActiveRefundedMinor()`, and classified non-4xx provider errors as `reconciliation_required`. |
| WH-001 | High | `backend/src/modules/payments/webhookEvent.model.ts` | `eventId` was globally unique rather than compound `{ provider: 1, eventId: 1 }`, and lifecycle lacked `received`, `retryable`, `dead_letter`, `attempts`, and `leaseExpiresAt`. Extended schema and added compound unique index. |
| WH-002 | High | `backend/src/modules/users/clerk.webhook.ts` | Clerk webhook handler had no persistent event deduplication. Wired `WebhookEventModel` (`provider: "clerk"`) with duplicate suppression and failure status updates. |
| INV-001 | High | `backend/src/modules/returns/admin.return.routes.ts` | `POST /:id/approve` with `restockNow: true` set `status: "completed"` before calling `restockApprovedReturn()`. Wrapped both operations in a single MongoDB transaction. |
| OPS-001 | Medium | `backend/src/modules/operations/maintenance.middleware.ts` | Used non-constant-time `===` for `x-maintenance-bypass` and silently swallowed lookup errors. Switched to `crypto.timingSafeEqual()`, added structured warning logging, and explicit `MAINTENANCE_FAIL_CLOSED` opt-in. |
| OPS-002 | Medium | `backend/src/modules/security/security.routes.ts` | `GET /backup-status` reported `configured_external` without verified backup/restore timestamps. Now truthfully returns `NOT_VERIFIED` / `UNKNOWN` with `restoreVerified: false`. |
| FE-001 | High | `frontend/src/lib/api.ts` | Silent fallback to `http://localhost:5000/api/v1` in production. Added `resolveApiBase()` with trailing-slash normalization and explicit production warning (preserving CI builds without env vars). |
| SEO-001 | Medium | `frontend/src/app/sitemap.ts` | Hardcoded `limit: "50"` product cap and synthetic `new Date()` timestamps. Replaced with paginated `fetchProductsWithMeta()` loop using real `updatedAt` timestamps when present. |
| SEO-002 | Low | `frontend/src/app/robots.ts` | Normalized trailing slash on `NEXT_PUBLIC_SITE_URL`. |

## C. Changed Files

- `backend/src/middleware/rbac.ts`
- `backend/src/modules/users/admin.staff.routes.ts`
- `backend/src/modules/payments/webhookEvent.model.ts`
- `backend/src/modules/payments/refund.model.ts`
- `backend/src/modules/payments/refund.routes.ts`
- `backend/src/modules/users/clerk.webhook.ts`
- `backend/src/modules/returns/admin.return.routes.ts`
- `backend/src/modules/operations/maintenance.middleware.ts`
- `backend/src/modules/security/security.routes.ts`
- `backend/tests/phase3_6_hardening.test.ts` (new)
- `frontend/src/lib/api.ts`
- `frontend/src/app/sitemap.ts`
- `frontend/src/app/robots.ts`

## D. Database Changes & Migration Safety

- `WebhookEventModel`: adds compound unique index `{ provider: 1, eventId: 1 }` and optional `attempts` / `leaseExpiresAt` fields. Before deploying to an environment with existing data, verify there are no duplicate `(provider, eventId)` pairs and drop the legacy single-field `eventId_1` unique index after the new compound index is built.
- `RefundModel`: extends `status` enum to include `reconciliation_required` (backwards-compatible additive enum value).

## E. Testing Evidence

- Baseline backend: `tsc --noEmit` PASS, `vitest run` 15 passed / 1 skipped (67 passed, 6 skipped), `tsc -p tsconfig.json` PASS. `eslint` unavailable locally (`command not found` — pre-existing environment gap).
- Baseline frontend: `tsc --noEmit` PASS, `next build` PASS.
- Post-remediation backend: `tsc --noEmit` PASS, `vitest run` **16 passed / 1 skipped (70 passed, 6 skipped)**, `tsc -p tsconfig.json` PASS.
- Post-remediation frontend: `tsc --noEmit` PASS.
- `tests/integration/replica_set.test.ts` (6 tests): `BLOCKED` locally (requires `RUN_INTEGRATION_TESTS=true` and live MongoDB replica set).
