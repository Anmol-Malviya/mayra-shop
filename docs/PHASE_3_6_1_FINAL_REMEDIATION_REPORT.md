# Phase 3.6.1 — Final Remediation, Regression Testing & Release Gate Report

**Branch:** `fix/phase-3.6.1-final-remediation` (based on `fix/phase-3.6-enterprise-hardening`)  
**Release Verdict:** **CONDITIONALLY PRODUCTION READY**

## 1. Findings Status

| Finding | Status | Evidence |
|---|---|---|
| Staff role escalation route tests (`admin.staff.routes.ts`) | **RESOLVED** | Added `backend/tests/phase3_6_1_staff_and_api.test.ts` covering `PRIVILEGED_ROLE_FORBIDDEN` (403), `TECHNICAL_ROLE_FORBIDDEN` (403), `SELF_ESCALATION_PREVENTED` (403), and `LAST_SUPER_ADMIN_PROTECTED` (409), asserting zero database writes on rejection. All 4 pass. |
| CI security audit gate (`.github/workflows/ci.yml`) | **RESOLVED** | Removed `continue-on-error: true` from `npm audit --audit-level=high` so high/critical vulnerabilities fail CI. |
| Webhook legacy index migration (`WebhookEventModel`) | **RESOLVED** | Added `backend/scripts/migrate_webhook_indexes.ts` with preflight duplicate detection, safe compound unique `{ provider: 1, eventId: 1 }` creation, and conditional drop of legacy `eventId_1` unique index only when `--apply` is passed and no duplicates exist. |
| Frontend production API URL fallback (`frontend/src/lib/api.ts`) | **RESOLVED** | Exported `resolveApiBase()` with strict URL/protocol validation; throws in production when `NEXT_PUBLIC_API_BASE_URL` is missing or malformed while preserving `http://localhost:5000/api/v1` in development. |
| Working tree artifact (`frontend/tsconfig.tsbuildinfo`) | **RESOLVED** | Restored to clean tracked state before branching. |
| Dependency vulnerabilities (`mongodb`/`mongoose`, `tinypool`, `zod`, `postcss`/`next`) | **BLOCKED** | Requires breaking major version upgrades (`mongoose@9`, `zod@4`, `vitest@5`, `next@16`). Not blindly bumped in this targeted remediation release. CI gate is now strict so releases cannot silently bypass them. |
| MongoDB replica-set integration tests (6 tests) | **BLOCKED** | Requires live MongoDB replica set (`RUN_INTEGRATION_TESTS=true`). |
| Local `backend` `eslint` binary | **BLOCKED** | `eslint` not installed in local `backend/node_modules` (`sh: eslint: command not found`). |

## 2. Changed Files

- `backend/tests/phase3_6_1_staff_and_api.test.ts` (new)
- `backend/scripts/migrate_webhook_indexes.ts` (new)
- `frontend/src/lib/api.ts`
- `.github/workflows/ci.yml`
- `docs/PHASE_3_6_1_FINAL_REMEDIATION_REPORT.md` (new)

## 3. Verification Commands & Results

- `cd backend && npm run typecheck` — **PASS**
- `cd backend && npm test` — **PASS** (17 passed / 1 skipped; **74 passed / 6 skipped**)
- `cd backend && npm run build` — **PASS**
- `cd frontend && npm run typecheck` — **PASS**

## 4. Remaining Deployment Prerequisites

1. Run `npm ci` in `backend/` and verify `npm run lint` passes.
2. Execute `tests/integration/replica_set.test.ts` against an isolated MongoDB replica set (`rs0`).
3. Run `backend/scripts/migrate_webhook_indexes.ts` (dry run first, then `--apply`) prior to deploying webhook updates on an existing database.
4. Set `NEXT_PUBLIC_API_BASE_URL` in production and CI build environments.
5. Plan and test breaking major upgrades for `mongoose@9`, `zod@4`, `vitest@5`, and `next@16` to clear `npm audit` findings.
