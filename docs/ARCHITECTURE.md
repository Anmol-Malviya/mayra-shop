# MAYRA ETHNIC — Greenfield Architecture & Project Blueprint

## 1. System Architecture
Modular monolith split cleanly into two deployable applications:
- **Frontend (`frontend/`)**: Next.js 15 App Router, React, TypeScript, Tailwind CSS, GSAP, `@clerk/nextjs`, Next Image Optimization. Deployed on **Vercel**.
- **Backend (`backend/`)**: Node.js 22, Express.js, TypeScript, Zod validation, Mongoose (MongoDB Atlas), Clerk server verification, Cloudinary signed uploads, Razorpay server orders & webhooks. Deployed on **Render**.
- **Database**: MongoDB Atlas with indexed collections, atomic inventory reservations, and versioned migrations.
- **Media**: Cloudinary (`AVIF`/`WebP`, video, raw/3D asset handling) with server-signed uploads.
- **Payments**: Razorpay (server-created orders, HMAC signature verification, idempotent webhooks, refunds).

```
[ Browser / Mobile ]
        │
        ▼
[ Next.js App Router (Vercel) ] ── Clerk Auth Session ──▶ [ Clerk ]
        │  REST /api/v1 (JSON + Bearer JWT)
        ▼
[ Express.js API (Render) ]
   ├── Auth & RBAC Middleware
   ├── Zod Validation & Rate Limiting
   ├── Business Modules (Products, Cart, Orders, Payments, Shipping, SEO, Admin)
   └── Integrations: MongoDB Atlas | Cloudinary | Razorpay | Notifications
```

## 2. Folder Structure
```text
mayra/
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (public)/          # /, /shop, /shop/[slug], /collections, /categories, /search, /cart, /checkout, /about, /contact, /faq, /journal, policies
│   │   │   ├── (auth)/            # /sign-in, /sign-up
│   │   │   ├── account/           # /account, /profile, /addresses, /orders, /wishlist, /notifications
│   │   │   ├── admin/             # /admin, /products, /categories, /collections, /inventory, /orders, /payments, /refunds, /customers, /coupons, /shipping, /returns, /reviews, /analytics, /showroom, /media, /staff, /roles, /settings, /audit-logs, /integrations, /seo/*
│   │   │   ├── robots.ts
│   │   │   ├── sitemap.ts
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   ├── components/
│   │   │   ├── showroom/          # BrandIntroAnimation, Navbar, FashionShowcase, InteractiveShowroomExperience, ProductDetailSection
│   │   │   ├── shop/              # ProductCard, Filters, CartDrawer, CheckoutFlow
│   │   │   ├── admin/             # AdminSidebar, DataTable, StatCard
│   │   │   ├── seo/               # JsonLd, Breadcrumbs
│   │   │   └── ui/                # Button, Input, Badge, Modal, Skeleton
│   │   ├── lib/                   # api.ts, types.ts, seo.ts, utils.ts
│   │   └── middleware.ts          # Clerk route protection
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   └── .env.example
├── backend/
│   ├── src/
│   │   ├── config/                # env.ts, db.ts, logger.ts
│   │   ├── middleware/            # auth.ts, rbac.ts, errorHandler.ts, rateLimit.ts, validate.ts, requestId.ts
│   │   ├── modules/               # health, auth, products, categories, collections, inventory, cart, wishlist, orders, payments, coupons, shipping, returns, reviews, customers, notifications, analytics, seo, content, showroom, uploads, admin, settings
│   │   ├── integrations/          # clerk.ts, cloudinary.ts, razorpay.ts, shipping.ts
│   │   ├── migrations/            # runner.ts + versioned migrations
│   │   ├── types/
│   │   ├── utils/                 # ApiError.ts, response.ts, stateMachines.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── docs/
│   └── ARCHITECTURE.md
└── README.md
```

## 3. Database Schema Plan (MongoDB / Mongoose)
Core collections with unique/compound indexes:
- `users` (unique `clerkId`, unique `email`, `role`, `permissions`, `isActive`)
- `categories` (unique `slug`, `parentId`, `status`, `seo`)
- `collections` (unique `slug`, `status`, `featured`, `seo`)
- `products` (unique `slug`, unique `sku`, `categoryId`, `collectionIds`, `basePrice`, `salePrice`, `variants[]`, `mediaAssets[]`, `status`, `featured`, `taxRate`, `seo`)
- `inventoryTransactions` (`productId`, `variantSku`, `type`, `quantity`, `previousStock`, `newStock`, `reason`, `actorId`)
- `carts` (`userId` / `guestSessionId`, `items[]`, `couponCode`)
- `wishlists` (`userId`, `productIds[]`)
- `addresses` (`userId`, shipping/billing fields, `isDefault`)
- `orders` (unique `orderNumber`, `userId` / `guestEmail`, immutable `items[]`, `subtotal`, `discount`, `taxBreakdown`, `shippingCost`, `total`, `orderStatus`, `paymentStatus`, `fulfillmentStatus`, `statusHistory[]`)
- `payments` (`orderId`, `provider`, `razorpayOrderId`, `razorpayPaymentId`, `amount`, `status`)
- `refunds` (`paymentId`, `orderId`, `amount`, `status`, `idempotencyKey`)
- `coupons` & `couponRedemptions`
- `returns`, `reviews`, `shipments`, `shipmentEvents`
- `invoices`, `creditNotes`
- `notifications`, `notificationPreferences`
- `showroomModels`, `homepageBanners`, `storeSettings`
- `staffRoles`, `adminAuditLogs`, `webhookEvents`, `idempotencyRecords`
- `blogArticles`, `blogCategories`, `faqs`, `seoRedirects`, `seoAuditRecords`, `searchAnalyticsEvents`

## 4. API Module Plan (`/api/v1`)
All responses follow `{ success: true, data, meta }` or `{ success: false, error: { code, message, details } }`.
- `GET /health/live`, `GET /health/ready`
- `GET/POST/PATCH/DELETE /api/v1/products` (+ `/:slug`)
- `GET/POST/PATCH/DELETE /api/v1/categories`, `/collections`
- `GET /api/v1/showroom`
- `GET/POST/PATCH/DELETE /api/v1/cart/items`
- `GET/POST/DELETE /api/v1/wishlist/items`
- `POST /api/v1/checkout/validate`
- `GET/POST /api/v1/orders`, `GET /api/v1/orders/:id`, `PATCH /api/v1/orders/:id/status`
- `POST /api/v1/payments/razorpay/order`, `/verify`, `POST /api/v1/webhooks/razorpay` (raw body), `POST /api/v1/payments/:id/refund`
- `GET /api/v1/inventory`, `POST /api/v1/inventory/adjustments`
- `GET/POST/PATCH/DELETE /api/v1/coupons`
- `POST /api/v1/shipping/shipments`, `GET /api/v1/shipping/shipments/:id`
- `GET/POST /api/v1/returns`, `PATCH /api/v1/returns/:id/status`
- `POST /api/v1/uploads/signature` (Cloudinary signed uploads)
- `GET /api/v1/admin/dashboard`, `/analytics`, `/audit-logs`
- `GET/PATCH /api/v1/admin/seo/*`, `GET /api/v1/seo/sitemap-data`

## 5. Authentication & RBAC Plan
- **Identity**: Clerk (`@clerk/nextjs` on frontend, token verification on backend).
- **Roles**: `guest`, `customer`, `support_manager`, `order_manager`, `product_manager`, `store_manager`, `super_admin`.
- **Enforcement**: Deny-by-default middleware checking JWT validity, role-to-permission matrix, and resource ownership (preventing IDOR). Never trust client-supplied roles, prices, stock, or payment status.

## 6. Route Map
- **Public**: `/`, `/shop`, `/shop/[slug]`, `/collections`, `/collections/[slug]`, `/categories/[slug]`, `/search`, `/cart`, `/checkout`, `/about`, `/contact`, `/faq`, `/journal`, `/journal/[slug]`, `/privacy-policy`, `/terms-and-conditions`, `/shipping-policy`, `/return-policy`
- **Auth**: `/sign-in`, `/sign-up`
- **Customer**: `/account`, `/account/profile`, `/account/addresses`, `/account/orders`, `/account/orders/[id]`, `/account/wishlist`, `/account/notifications`
- **Admin**: `/admin`, `/admin/dashboard`, `/admin/products`, `/admin/products/new`, `/admin/products/[id]`, `/admin/categories`, `/admin/collections`, `/admin/inventory`, `/admin/orders`, `/admin/orders/[id]`, `/admin/payments`, `/admin/refunds`, `/admin/customers`, `/admin/coupons`, `/admin/shipping`, `/admin/returns`, `/admin/reviews`, `/admin/analytics`, `/admin/showroom`, `/admin/media`, `/admin/staff`, `/admin/roles`, `/admin/settings`, `/admin/audit-logs`, `/admin/integrations`, `/admin/seo/*`

## 7. SEO, GEO, AEO, Technical SEO & SXO Architecture
- Dynamic `generateMetadata` on all storefront routes (unique title, description, canonical, OpenGraph).
- `app/robots.ts` blocking `/admin`, `/account`, `/cart`, `/checkout`, `/api`.
- `app/sitemap.ts` pulling published canonical products, collections, categories, and journal articles.
- JSON-LD structured data helper (`Organization`, `WebSite`, `Product`, `Offer`, `BreadcrumbList`, `Article`, `FAQPage`).
- Admin SEO module managing metadata, redirects, and structured data settings.
- Clean orange-and-white visual identity preserving cinematic intro, logo-to-navbar morph, circular showroom, and product FLIP transitions with `prefers-reduced-motion` support.

## 8. Environment Variable Specification
See `frontend/.env.example` and `backend/.env.example` (placeholders only, zero secrets in Git).

## 9. Development Phases
1. **Phase 0**: Architecture & Blueprint (Complete)
2. **Phase 1**: Backend & Frontend Scaffolding, Env Validation, MongoDB, Logging, Health Checks, RBAC
3. **Phase 2**: Product/Category/Collection/Showroom Models, APIs & Admin CRUD
4. **Phase 3**: Storefront, Orange-and-White Interactive Showroom Animations, Shop, Product Detail, Cart, Wishlist, Checkout
5. **Phase 4**: Orders, Inventory Reservations, State Machines, Razorpay Payments & Webhooks
6. **Phase 5**: Shipping Adapter, GST/Invoicing, Returns, Refunds, Notifications, Admin Analytics & SEO Module
7. **Phase 6**: Verification (Type checks, Unit tests, Production builds)
