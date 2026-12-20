# MAYRA ETHNIC

Production-oriented men's ethnic fashion e-commerce platform combining an interactive orange-and-white showroom with a full customer storefront, admin dashboard, and Express/MongoDB backend.

## Structure
- `frontend/` — Next.js App Router, React, TypeScript, Tailwind CSS, GSAP, Clerk.
- `backend/` — Node.js, Express.js, TypeScript, MongoDB/Mongoose, Zod, Cloudinary, Razorpay.
- `docs/ARCHITECTURE.md` — Complete greenfield architecture & blueprint.

## Quick Start

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

## Verification
```bash
cd backend && npm run typecheck && npm test && npm run build
cd frontend && npm run typecheck && npm run build
```
# mayra-shop
