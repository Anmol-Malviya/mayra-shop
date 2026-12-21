# Security Audit — MAYRA ETHNIC (SRS v3.0)

## 1. Verified Controls

- **Identity & Server-Side RBAC:** Clerk JWT verified server-side; `auth.ts` resolves `AdminUserModel` + `UserModel` status and assigned `Role` documents from MongoDB (never trusts `verified.metadata.role`). Suspended/deactivated/deleted accounts return `403 ACCOUNT_INACTIVE`.
- **Namespaced Least-Privilege Permissions:** Strict separation across `business.*`, `eng.*`, `security.*`, and `ops.*`. `developer` has no default access to finance, secrets, or unrestricted production data (`TC-DEV`). `security_auditor` is strictly read-only.
- **Immutable Audit & Security Evidence:** `auditLogs` and `securityEvents` enforce append-only semantics via Mongoose pre-hooks blocking all updates/deletes; no `DELETE` routes exist for either collection (`TC-SEC`). Secrets/tokens/card data/PII are recursively redacted before persistence.
- **Security Event Recording:** Fire-and-forget emission on 401/403, invalid Razorpay/Clerk webhook signatures, and 429 rate-limit hits.
- **Payment, Refund & Webhook Integrity:**
  - HMAC-SHA256 verification with `crypto.timingSafeEqual` on raw `Buffer` bodies.
  - Authoritative integer-paise (`*Minor` + `INR`) calculations and storage.
  - Idempotent, atomic coupon redemption (`COUPON_EXHAUSTED` on race) and transactional refunds (`422 EXCESS_REFUND` on excess, `TC-019`).
  - `canApplyPaymentEvent()` prevents terminal payment state regression.
- **Upload Hardening (`TC-021`):** Cloudinary signed uploads restricted to allowlisted folders (`products`, `categories`, `collections`, `banners`), allowed image/video formats (blocks `raw`), and max file sizes.
- **Request Hardening:** Helmet, strict CORS allowlist, rate limiting, Zod validation (rejects negative qty, invalid IDs, NoSQL operator strings, mass assignment), and explicit `413 PAYLOAD_TOO_LARGE` / `400 INVALID_JSON` handling.
- **OpenAPI 3.1 Docs:** `backend/openapi/openapi.yaml` served only when `NODE_ENV !== "production"`.

## 2. Issues Caught & Fixed During Verification

1. **Duplicate Mongoose index warnings** on `CartModel` (`userId`, `guestSessionId`) removed.
2. **CMS router middleware scoping:** `adminCmsRouter.use(...)` previously ran on `/api/v1/admin` and intercepted sibling routes (e.g., `/api/v1/admin/audit-logs`). Scoped explicitly to `/pages` and `/banners`.
3. **Oversized payload / malformed JSON status mapping:** `errorHandler.ts` previously turned body-parser `413` and `400` errors into `500 INTERNAL_SERVER_ERROR`. Fixed to return `413 PAYLOAD_TOO_LARGE` and `400 INVALID_JSON`.

## 3. Automated Test & Build Evidence

- `npm run typecheck` (`backend/`): **passed** (exit code `0`)
- `npm run build` (`backend/`): **passed** (exit code `0`)
- Unit test suite (`backend/`): **`15 passed` test files, `67 passed` tests** (covering `TC-001`–`TC-025`, `TC-DEV`, `TC-SEC`, `TC-OPS`, and security sweep)
- Live MongoDB Atlas replica-set integration suite (`tests/integration/replica_set.test.ts`): **`1 passed (1)` file, `6 passed (6)` tests**

## 4. Remaining External Pre-Launch Items

- Rotate any shared MongoDB Atlas, Cloudinary, Clerk, and Razorpay credentials.
- Install `eslint` + `@typescript-eslint/parser` in `backend/devDependencies` and address any `npm audit --audit-level=high` findings before enforcing strict CI gating.
- Complete live Razorpay test-mode browser checkout + webhook roundtrip and Atlas backup/restore drill (tracked in [GO_LIVE_VERIFICATION_CHECKLIST.md](./GO_LIVE_VERIFICATION_CHECKLIST.md)).
