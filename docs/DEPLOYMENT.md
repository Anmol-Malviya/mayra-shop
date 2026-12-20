# MAYRA ETHNIC — Deployment Guide

## 1. Frontend (Vercel)
- Root Directory: `frontend`
- Build Command: `npm run build`
- Environment Variables:
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
  - `CLERK_SECRET_KEY`
  - `NEXT_PUBLIC_API_BASE_URL` (Render backend URL + `/api/v1`)
  - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
  - `NEXT_PUBLIC_SITE_URL` (production domain)
  - `NEXT_PUBLIC_RAZORPAY_KEY_ID` (public key only)

## 2. Backend (Render)
- Root Directory: `backend`
- Build Command: `npm run build`
- Start Command: `npm start`
- Health Check Path: `/health/ready`
- Environment Variables:
  - `NODE_ENV=production`
  - `PORT` (provided by Render)
  - `MONGODB_URI`
  - `CLERK_SECRET_KEY`
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
  - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
  - `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`

## 3. Pre-Launch Checklist
1. Rotate all development secrets before production.
2. Verify `/health/live` and `/health/ready` return `200`.
3. Configure Razorpay webhook URL pointing to `https://<backend>/api/v1/payments/webhook`.
4. Confirm GitHub Actions CI passes on `main`.


## Razorpay Checkout Environment Variables (Phase 6)

- **Backend**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Frontend**: `NEXT_PUBLIC_RAZORPAY_KEY_ID`
- Never commit secret values or expose `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` to the frontend.
