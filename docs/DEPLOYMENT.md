# Deployment Checklist — MAYRA ETHNIC (Phase 6.1)

**Current Status: `BLOCKED`** — do not deploy to live Razorpay production until a real test-mode payment and webhook roundtrip are verified.

## Pre-Deployment Gates
1. **CI Green**: All three jobs (`backend`, `backend-integration`, `frontend`) passing on `main`.
2. **Test-Mode Roundtrip**: Execute a real Razorpay test-mode checkout, verify server-side capture, order status update, inventory confirmation, and duplicate webhook handling.
3. **Environment Configuration**:
   - Backend: `MONGODB_URI` (Atlas replica set), `CLERK_SECRET_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, Cloudinary keys.
   - Frontend: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`.
4. **Live Cutover**: Switch Razorpay keys only after test-mode verification and webhook endpoint URL registration succeed.
