# Phase 3.6.4 — Enterprise Dependency Security Remediation Report

**Branch:** `fix/phase-3.6.4-dependency-security`  
**Base commit:** `211ff84` (`main`)  
**Release Verdict:** **NOT READY** (actionable high/critical advisories remain; all require SemVer-major upgrades)

## 1. Baseline Vulnerability Audit

### Backend (`npm audit --json`)
**Counts:** `total: 11` | `critical: 5` | `high: 1` | `moderate: 5` | `low: 0` | `info: 0`

| Package | Severity | Direct | Exposure | Affected Range | Patched Major Upgrade |
|---|---|---:|---|---|---|
| `mongoose` | critical | yes | runtime | `0.0.3 - 0.0.6 \|\| 5.7.6 - 9.11.4` | `mongoose@9.13.6` (major) |
| `mongodb` | critical | no | runtime | `3.3.3 - 7.9.0-dev.20261119.sha.37e6a04c` | via `mongoose@9.13.6` |
| `zod` | high | yes | runtime | `<4.6.6` | `zod@4.6.7` (major) |
| `vitest` | critical | yes | dev | `<=4.1.10` | `vitest@5.1.2` (major) |
| `tinypool` | critical | no | dev | `<=2.1.1` | via `vitest@5.1.2` |
| `vite` | critical | no | dev | `<=6.4.5` | via `vitest@5.1.2` |
| `@vitest/mocker` | moderate | no | dev | `<=4.1.11` | via `vitest@5.1.2` |
| `esbuild` | moderate | no | dev | `<=0.24.2` | via `vitest@5.1.2` |
| `vite-node` | moderate | no | dev | `<=2.2.0-beta.2` | via `vitest@5.1.2` |
| `nodemon` | moderate | yes | dev | `>=3.1.12` | `nodemon@3.1.11` (downgrade) |
| `minimatch` | moderate | no | dev | `7.0.0 - 11.0.7` | via `nodemon@3.1.11` |

### Frontend (`npm audit --json`)
**Counts:** `total: 3` | `critical: 0` | `high: 2` | `moderate: 1` | `low: 0` | `info: 0`

| Package | Severity | Direct | Exposure | Affected Range | Patched Major Upgrade |
|---|---|---:|---|---|---|
| `postcss` | high | no | build/runtime | `<=8.5.22` | via `next@16.5.3` |
| `zod` | high | yes | runtime | `<4.6.6` | `zod@4.6.7` (major) |
| `next` | moderate | yes | runtime | `9.3.4-canary.0 - 16.3.0-preview.10` | `next@16.5.3` (major) |

## 2. Why Upgrades Were Not Applied Blindly

All high and critical advisories require **SemVer-major breaking upgrades** (`mongoose@9`, `zod@4`, `vitest@5`, `next@16`). Per strict execution rules, no blind `npm audit fix --force` was performed, and the strict CI gate (`npm audit --audit-level=high` without `continue-on-error: true`) remains enforced.

## 3. Controlled Upgrade Plan

1. **PR 1 — `zod@4.6.7` (backend + frontend):** Update schema definitions/error formatting, run request-validation and checkout tests, verify `tsc --noEmit` and builds.
2. **PR 2 — `vitest@5.1.2` (backend dev-only):** Update test config if needed, run full `vitest run` (all 17 unit/verification suites + `replica_set.test.ts` on `rs0`).
3. **PR 3 — `mongoose@9.13.6` (backend runtime):** Review transaction/session APIs, index options, and TypeScript types across all models; verify all 6 `replica_set.test.ts` transaction tests on MongoDB 7 `rs0`.
4. **PR 4 — `next@16.5.3` (frontend runtime):** Verify App Router, Clerk `@clerk/nextjs` compatibility, middleware, sitemap/robots metadata, and production `next build`.

## 4. CI & Verification Status

- `.github/workflows/ci.yml`: `continue-on-error: true` remains removed from `npm audit --audit-level=high` — high/critical advisories strictly block CI.
- Live MongoDB replica-set tests (`tests/integration/replica_set.test.ts`) and GitHub Actions run inspection remain **BLOCKED** locally (`docker`, `mongod`, `gh` not installed).
