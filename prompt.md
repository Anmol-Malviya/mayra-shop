MAYRA ETHNIC — COMPLETE MASTER SYSTEM SPECIFICATION & IMPLEMENTATION PROMPT V4
0. ROLE AND MISSION
Act as a Principal Software Architect, Senior Full-Stack Engineer, Backend Engineer, Database Architect, DevOps Engineer, Security Engineer, SEO Architect, GEO/AEO Specialist, Technical SEO Engineer, UX/SXO Specialist, and QA Engineer.
Your mission is to transform the existing MAYRA ETHNIC project into a complete, secure, scalable, high-performance, production-oriented fashion e-commerce platform.
This is an existing project. You MUST inspect the complete repository before making implementation changes.
The final platform must combine:
Existing interactive fashion showroom.
Complete customer-facing e-commerce website.
Complete admin management system.
Secure backend and database architecture.
Payment and order management.
Inventory, shipping, returns, and refunds.
SEO, GEO, AEO, Local SEO, and Technical SEO.
SXO and conversion optimization.
Security, monitoring, deployment, and recovery.
Automated testing and production-readiness verification.
Primary objective: Transform the existing interactive MAYRA ETHNIC showroom into a complete online fashion business without destroying its existing visual identity and interactive experience.
The output must be a working business platform, not just a beautiful frontend or disconnected modules.
1. NON-NEGOTIABLE PROJECT RULES
Audit the entire repository before coding.
Preserve the existing design, brand identity, assets, and working animations.
Do not replace the showroom with a generic e-commerce template.
Do not delete working functionality without a verified reason.
Reuse compatible existing components and dependencies.
Use modular, maintainable, strongly typed code.
Never hardcode credentials, API keys, permissions, prices, or sensitive configuration.
Never trust client-side prices, inventory, payment status, or user roles.
All critical business operations must be validated on the server.
All protected API endpoints must enforce authorization.
Every major feature must have loading, empty, success, and error states.
Do not leave fake buttons, dummy APIs, placeholder integrations, or nonfunctional controls.
Do not mark a feature complete without implementation and verification.
Do not expose secrets, stack traces, or sensitive database information.
Do not introduce unnecessary microservices, Kubernetes, Redis, or complex infrastructure.
Do not perform destructive database changes without backup and migration planning.
Inspect Git status and preserve uncommitted user work.
Do not invent business addresses, product details, reviews, certifications, or brand claims.
Do not promise guaranteed rankings, zero downtime, unlimited scalability, or absolute security.
Preserve the original showroom experience while optimizing performance and accessibility.
If a requirement conflicts with the current repository, explain the conflict and propose a safe migration.
2. BRAND IDENTITY & EXISTING SHOWROOM PRESERVATION
Brand identity
MAYRA ETHNIC is a premium men's fashion showroom and e-commerce brand.
Preserve the existing:
Orange-and-white brand identity.
MAYRA logo.
Cinematic orange intro.
Logo-to-navbar morphing.
Curved logo pocket.
Circular/clockwise fashion model formation.
Interactive fashion showcase.
Subtle garment movement.
Model selection.
Model-to-product FLIP transition.
Product detail experience.
Existing typography and visual proportions.
Responsive design.
Do not redesign the existing homepage into a conventional split-screen hero or generic product grid.
Repository inspection
Inspect all actual components, routes, assets, and dependencies.
Previously identified filenames may include:
BrandIntroAnimation.tsx
Navbar.tsx
FashionShowcase.tsx
InteractiveShowroomExperience.tsx
ProductDetailSection.tsx
types.ts
admin/page.tsx
These are references only. Verify the actual repository before relying on them.
Inspect existing:
Product assets.
Images.
Videos.
3D models.
Animation timelines.
APIs.
MongoDB models.
Admin functionality.
Authentication.
Existing deployments.
Showroom integration
Connect the existing showroom to real database products.
Each showroom product must support:
Product ID.
Name.
Description.
Price.
Discount price.
Category.
Collection.
Sizes.
Colors.
Variants.
SKU.
Stock.
Images.
Product status.
Slug.
SEO metadata.
All products must be managed through the admin panel.
Changes to products must update public showroom data using appropriate cache invalidation.
Do not use hardcoded sample products in production.
Animation engineering
Use the existing GSAP architecture wherever possible.
Requirements:
No duplicate timelines.
Proper cleanup of GSAP timelines and ScrollTriggers.
Prevent transition race conditions.
Coordinate browser history and animation transitions.
Prevent layout shifts.
Support mobile touch interaction.
Respect reduced-motion preferences.
Lazy-load noncritical media.
Optimize 3D assets.
Provide fallbacks when WebGL is unavailable.
Avoid unnecessary React re-renders during animations.
Do not introduce competing intro animations.
3. TECHNOLOGY STACK
Use this stack unless repository inspection identifies a necessary compatibility change.
Frontend
Next.js App Router.
React.
TypeScript.
Tailwind CSS.
GSAP.
Next.js Image Optimization.
React Server Components where appropriate.
Backend
Node.js.
Express.js.
TypeScript.
REST APIs.
Zod validation.
Centralized error handling.
Structured logging.
Database
MongoDB Atlas.
Mongoose.
Proper indexes.
Atomic inventory operations.
Transactions where supported and appropriate.
Authentication
Clerk.
Server-side token verification.
Session validation.
Role-based access control.
Media
Cloudinary.
Signed uploads.
Responsive transformations.
Image, video, and 3D asset handling.
Payments
Razorpay.
Server-created payment orders.
Signature verification.
Webhooks.
Refunds.
Reconciliation.
Deployment
Frontend: Vercel.
Backend: Render.
Database: MongoDB Atlas.
Media: Cloudinary.
Authentication: Clerk.
Payments: Razorpay.
Keep integrations modular and replaceable.
4. SYSTEM ARCHITECTURE
Use a modular monolith architecture initially.
Separate:
Frontend
Public storefront.
Interactive showroom.
Product discovery.
Shopping cart.
Checkout.
Customer account.
Admin dashboard.
SEO content and metadata management.
Backend
Authentication.
Authorization.
Users.
Products.
Categories.
Collections.
Inventory.
Cart.
Orders.
Payments.
Coupons.
Shipping.
Returns.
Refunds.
Reviews.
Notifications.
Analytics.
SEO content.
Uploads.
Settings.
Database
MongoDB collections.
References and validation.
Indexes.
Migrations.
Audit records.
Suggested backend organization:
backend/src/
config/
middleware/
modules/
integrations/
jobs/
validators/
types/
utils/
app.ts
server.ts
Adapt to the existing architecture rather than creating duplicate modules.
Do not introduce microservices without a documented need.
5. USER ROLES & RBAC
Implement server-enforced Role-Based Access Control.
Guest
Can:
Browse public pages.
Explore showroom.
Search products.
View collections.
View product details.
Use a temporary cart.
Use a guest wishlist if supported.
Begin guest checkout.
Register or sign in.
Cannot:
Access customer-private records.
Access admin.
Modify products or inventory.
Customer
Can:
Manage own profile.
Manage own addresses.
Manage own cart.
Manage own wishlist.
Place orders.
View own orders.
Track shipments.
Request eligible returns.
View own payment history.
Submit reviews.
Manage notification preferences.
Cannot:
Access another customer's data.
Modify product prices.
Change payment status.
Access admin APIs.
Super Admin
Can:
Access all admin modules.
Manage staff and roles.
Manage products and collections.
Manage inventory.
Manage orders.
Manage payments and refunds.
Manage shipping.
Manage customers.
Manage coupons.
View financial reports.
Manage integrations and settings.
View audit logs.
Store Manager
Can manage products, collections, inventory, orders, and customer support within assigned permissions.
Cannot manage Super Admin accounts or sensitive provider credentials.
Product Manager
Can manage products, media, categories, collections, variants, and showroom configuration.
Cannot process refunds or manage payment credentials.
Order Manager
Can manage permitted orders, fulfillment, shipment records, and eligible returns.
Cannot change prices or staff permissions.
Support Manager
Can manage support requests and view permitted customer/order details.
Cannot modify payment records or issue unauthorized refunds.
Permission identifiers
Implement granular permissions:
products.read
products.create
products.update
products.delete
products.publish
inventory.read
inventory.update
orders.read
orders.update
orders.cancel
payments.read
payments.refund
customers.read
customers.update
coupons.manage
shipping.manage
returns.manage
analytics.read
staff.read
staff.manage
settings.manage
audit.read
seo.read
seo.manage
content.manage
Create an explicit role-to-permission matrix.
Rules:
Deny by default.
Enforce permissions on backend endpoints.
Validate resource ownership.
Prevent privilege escalation.
Never trust client-supplied roles.
6. COMPLETE ROUTE ARCHITECTURE
Adapt paths to existing conventions.
Public
/
/shop
/shop/[slug]
/collections
/collections/[slug]
/categories/[slug]
/search
/cart
/checkout
/about
/contact
/faq
/privacy-policy
/terms-and-conditions
/shipping-policy
/return-policy
/journal
/journal/[slug]
Customer
/sign-in
/sign-up
/account
/account/profile
/account/addresses
/account/orders
/account/orders/[id]
/account/wishlist
/account/notifications
Admin
/admin
/admin/dashboard
/admin/products
/admin/products/new
/admin/products/[id]
/admin/categories
/admin/collections
/admin/inventory
/admin/orders
/admin/orders/[id]
/admin/payments
/admin/refunds
/admin/customers
/admin/customers/[id]
/admin/coupons
/admin/shipping
/admin/returns
/admin/reviews
/admin/analytics
/admin/showroom
/admin/media
/admin/staff
/admin/roles
/admin/notifications
/admin/settings
/admin/audit-logs
/admin/integrations
/admin/seo
/admin/seo/products
/admin/seo/collections
/admin/seo/categories
/admin/seo/pages
/admin/seo/blog
/admin/seo/redirects
/admin/seo/sitemaps
/admin/seo/structured-data
/admin/seo/local-business
/admin/seo/settings
Access rules
Guests cannot access private customer data.
Customers cannot access admin.
Admin access requires authentication and permission checks.
APIs must enforce access independently of frontend routing.
Return correct 401, 403, and 404 responses.
7. DATA OWNERSHIP & SOURCE OF TRUTH
Data
Authoritative source
Product details
MongoDB
Product prices
MongoDB
Stock
MongoDB
Product media
Cloudinary references in MongoDB
Identity
Clerk
Customer profile
MongoDB linked to Clerk ID
Cart
Server/database
Wishlist
MongoDB
Orders
MongoDB
Historical item prices
Immutable order snapshot
Payment status
Verified Razorpay events and reconciliation
Shipment status
Provider events and server records
Coupons
MongoDB
Tax configuration
Server-controlled settings
Staff permissions
Server-side authorization
Audit history
MongoDB
SEO metadata
MongoDB/CMS
Sitemap content
Published canonical content
Analytics
Verified event collection/provider data
Never trust the browser for price, inventory, permissions, payment status, or tax calculation.
8. DATA FETCHING & CACHING
Define explicit rendering and caching rules.
Static
Use static rendering for suitable stable content:
Informational pages.
Public policies.
Brand information.
Stable editorial content.
ISR / public cache
Use for:
Published products.
Categories.
Collections.
Homepage product sections.
Public showroom data.
Public content.
Dynamic/private
Use dynamic server fetching for:
Cart.
Checkout.
Orders.
Payments.
Customer profile.
Addresses.
Admin dashboard.
Inventory mutations.
Refunds.
Private analytics.
Never place customer or admin information in a shared public cache.
Suggested starting TTL
Products: 5–15 minutes.
Categories: 15–30 minutes.
Collections: 15–30 minutes.
Homepage sections: 5–15 minutes.
Public settings: 15–30 minutes.
Private and financial data: no shared cache.
Revalidate inventory during checkout even if public product pages are cached.
Implement tag-based invalidation.
Document cache keys, TTLs, invalidation events, and stale-data behavior.
9. DATABASE ARCHITECTURE
Required MongoDB collections:
users
products
productVariants
categories
collections
inventoryTransactions
carts
wishlists
addresses
orders
payments
refunds
coupons
couponRedemptions
returns
reviews
shipments
shipmentEvents
invoices
creditNotes
notifications
notificationPreferences
supportRequests
homepageBanners
showroomModels
storeSettings
staffRoles
adminAuditLogs
newsletterSubscribers
webhookEvents
idempotencyRecords
blogArticles
blogCategories
faqs
seoRedirects
seoAuditRecords
searchAnalyticsEvents
Add other collections only when justified.
Product schema
Include:
name
slug
description
shortDescription
SKU
categoryId
collectionIds
images
mediaAssets
basePrice
salePrice
currency
variants
sizes
colors
stock
reservedQuantity
lowStockThreshold
status
featured
tags
SEO metadata
createdBy
updatedBy
timestamps
Variant schema
Include:
SKU.
Size.
Color.
Price override where supported.
Stock.
Reserved quantity.
Active status.
Order schema
Include:
Order number.
Customer or guest reference.
Immutable item snapshots.
Product/variant references.
Quantity.
Unit price.
Discount.
Tax.
Shipping.
Total.
Billing snapshot.
Shipping snapshot.
Payment reference.
Order status.
Payment status.
Fulfillment status.
Cancellation details.
Return details.
Timestamps.
Indexes
Create indexes for:
Unique product slug.
Unique SKU.
Unique order number.
Clerk user ID.
Category and collection.
Product publication status.
Customer/order date.
Payment provider references.
Webhook event ID.
Shipment tracking.
Coupon code.
Search fields.
SEO content slugs.
Use compound indexes based on actual query patterns.
10. DATABASE MIGRATION & RECOVERY
Implement versioned migrations.
Requirements:
Migration version tracking.
Safe repeat execution.
Backup before risky migration.
Existing-record validation.
Rollback or forward-recovery plan.
Staging migration tests.
No automatic production collection deletion.
No silent data loss.
Document irreversible migrations.
Do not run destructive migrations without explicit authorization.
11. COMPLETE CUSTOMER E-COMMERCE
Homepage
Preserve the original showroom.
Integrate:
Featured products.
New arrivals.
Best sellers.
Collections.
Promotional banners.
Brand information.
Trust information.
Newsletter.
Footer and policies.
Do not force generic sections that damage the showroom experience.
Shop
Implement:
Product listing.
Category filters.
Collection filters.
Size filters.
Color filters.
Price range.
Availability.
Sorting.
Pagination.
Search.
Loading/empty/error states.
Product page
Implement:
Product gallery.
Image zoom.
Description.
Size and color selection.
Stock status.
Price and discount.
Size guide.
Quantity.
Add to cart.
Wishlist.
Related products.
Delivery information.
Return policy.
Cart
Implement:
Add.
Remove.
Update quantity.
Variant selection.
Stock validation.
Coupon.
Subtotal.
Discount.
Shipping.
Tax.
Final total.
Recalculate everything on the server.
Checkout
Support guest and authenticated checkout.
Guest checkout:
Contact information.
Delivery information.
Secure guest session.
Order linkage to a verified account later.
Authenticated checkout:
Saved addresses.
Address editing.
Server-side pricing.
Stock validation.
Tax and shipping calculation.
Pending order creation.
Secure payment initiation.
Prevent duplicate orders and checkout race conditions.
Customer account
Profile.
Addresses.
Orders.
Order details.
Tracking.
Wishlist.
Payment history.
Returns.
Notification preferences.
Enforce record ownership.
12. ADMIN DASHBOARD
Create a complete operational dashboard.
Dashboard metrics
Gross sales.
Net sales.
Orders.
Pending orders.
Completed orders.
Cancelled orders.
Average order value.
Revenue trends.
Top products.
Low-stock products.
Payment failures.
Return requests.
Shipment problems.
Define metrics precisely, including date range, timezone, taxes, refunds, and cancellations.
Product management
Create/edit/archive products.
Publish/unpublish.
Upload images.
Reorder gallery.
Manage variants.
Manage sizes and colors.
Manage SKU.
Manage price.
Manage stock.
Manage categories.
Manage collections.
Manage SEO metadata.
Preview products.
Bulk actions.
Inventory
Current stock.
Reserved stock.
Available stock.
Low-stock alerts.
Stock adjustment.
Inventory history.
Variant-level management.
Reason for manual adjustments.
Orders
Search and filter.
View order details.
Update permitted fulfillment status.
Print invoice.
Add tracking.
Cancellation workflow.
Return workflow.
Refund workflow.
Customers
Profiles.
Order history.
Permitted contact details.
Support history.
Customer status.
Internal notes with appropriate access.
Coupons
Fixed discounts.
Percentage discounts.
Minimum order.
Maximum discount.
Start and expiry.
Usage limits.
Customer restrictions.
Product/category restrictions.
Active status.
Showroom management
Select showroom products.
Manage product order.
Manage visibility.
Manage model associations.
Manage media assets.
Settings
Store details.
Currency.
Tax.
Shipping.
Returns.
Contact information.
Social links.
Homepage configuration.
Notifications.
Integrations.
13. INVENTORY CONCURRENCY
Prevent overselling using:
Atomic stock updates.
Variant-level inventory.
Stock reservations.
Reservation expiry.
Reservation release.
Verified payment transitions.
Idempotent inventory operations.
Negative stock prevention.
Inventory transaction history.
Reservation lifecycle:
available → reserved → committed
Failure lifecycle:
reserved → released
Use transactions where supported.
If transactions are unavailable, document compensating actions and consistency guarantees.
Never rely on a product page's previously displayed stock count.
14. ORDER, PAYMENT & RETURN STATE MACHINES
Order states
pending
confirmed
processing
packed
shipped
delivered
cancelled
return_requested
returned
partially_returned
Payment states
pending
authorized
captured
failed
partially_refunded
refunded
disputed
Return states
requested
approved
rejected
pickup_scheduled
received
inspected
completed
Validate every transition.
Record:
Actor.
Timestamp.
Previous state.
New state.
Reason.
Related event.
Prevent arbitrary status changes.
15. RAZORPAY PAYMENT SYSTEM
Implement secure Razorpay integration.
Payment flow
Customer confirms checkout.
Backend validates products, variants, prices, stock, coupons, taxes, and shipping.
Backend creates pending order.
Backend reserves inventory if enabled.
Backend creates Razorpay order.
Frontend opens Razorpay Checkout.
Customer completes payment.
Frontend submits payment references and signature.
Backend verifies signature.
Verified provider evidence updates payment/order state.
Inventory commitment occurs through the defined state transition.
Customer receives confirmation.
Webhooks
Verify signatures.
Use raw request body.
Correct middleware order.
Store event IDs.
Enforce idempotency.
Prevent duplicate processing.
Handle retries.
Record failed events.
Provide reconciliation tools.
Handle:
Failed payment.
Cancelled payment.
Timeout.
Duplicate checkout.
Duplicate webhook.
Delayed webhook.
Signature mismatch.
Captured payment with failed order update.
Refund failure.
Never trust browser payment success as authoritative.
Refunds
Permission-controlled.
Server-side provider requests.
Idempotency.
Partial refunds where supported.
Webhook reconciliation.
Refund history.
Audit trail.
Keep test and live credentials separate.
16. SHIPPING & DELIVERY
Create a provider-independent shipping adapter.
Support:
Shipping rates.
Address validation.
Shipment creation.
Tracking number.
Carrier.
Tracking URL.
Status updates.
Delivery events.
Failed delivery.
Return pickup.
Shipment cancellation where supported.
Do not assume a provider before credentials and requirements are confirmed.
Support manual shipment management as a functional fallback.
Never fabricate tracking information.
17. GST, TAX & INVOICING
Implement configurable India-focused tax support.
Include:
Product tax classification.
Configurable GST rates.
Inclusive/exclusive pricing.
Taxable value.
Discount allocation.
Shipping tax treatment.
CGST/SGST/IGST based on validated rules.
Invoice numbering.
Invoice date.
Seller details.
Customer details.
Tax breakdown.
Credit notes.
Refund records.
Do not hardcode one tax rate for every product.
Have a qualified Indian tax professional validate production tax and invoice compliance.
18. CLOUDINARY MEDIA MANAGEMENT
All product uploads must happen through admin.
Implement:
Signed uploads.
Server authorization.
File type validation.
File size limits.
Folder structure.
Responsive image transformations.
AVIF/WebP.
Video handling.
Raw and 3D asset handling.
Image ordering.
Alt text.
Asset replacement.
Safe deletion.
Do not use image-upload logic for every resource type.
Store Cloudinary public IDs and metadata in MongoDB.
Never expose Cloudinary API secrets in the frontend.
Do not delete referenced media without a safe replacement or archival process.
19. NOTIFICATION SYSTEM
Support:
Order confirmation.
Payment confirmation.
Payment failure.
Order processing.
Shipment dispatched.
Delivery.
Cancellation.
Return updates.
Refund updates.
Low-stock alerts.
Admin alerts.
Channels:
Email.
In-app.
SMS/WhatsApp after provider configuration.
Implement:
Templates.
Preferences.
Delivery status.
Retry.
Failure logs.
Duplicate prevention.
Template variables.
Respect consent and applicable communication requirements.
20. SEARCH & PRODUCT DISCOVERY
Implement:
Product name search.
SKU search.
Category.
Collection.
Tags.
Size.
Color.
Availability.
Price range.
Sorting.
Start with indexed MongoDB queries.
Use dedicated search infrastructure only when justified by measured scale.
Implement:
Debounced suggestions.
Pagination.
Safe query parsing.
Search analytics.
No unbounded scans.
21. MULTI-ADMIN CONCURRENCY
Implement optimistic concurrency using version or updatedAt checks.
When two administrators edit the same record:
Detect conflict.
Return a conflict response.
Explain that the record changed.
Require refresh or comparison.
Do not silently overwrite changes.
Use atomic business operations for inventory, payments, refunds, and order transitions.
22. API ARCHITECTURE
Use versioned REST APIs under:
/api/v1
Modules:
Authentication.
Users.
Products.
Categories.
Collections.
Inventory.
Cart.
Wishlist.
Checkout.
Orders.
Payments.
Coupons.
Shipping.
Returns.
Refunds.
Reviews.
Customers.
Notifications.
Analytics.
SEO.
Content.
Uploads.
Admin.
Settings.
Representative endpoints:
GET /products
GET /products/:slug
POST /products
PATCH /products/:id
DELETE /products/:id
GET /categories
GET /collections
GET /cart
POST /cart/items
PATCH /cart/items/:id
DELETE /cart/items/:id
GET /wishlist
POST /wishlist/items
DELETE /wishlist/items/:id
POST /checkout/validate
POST /orders
GET /orders
GET /orders/:id
POST /payments/razorpay/order
POST /payments/razorpay/verify
POST /webhooks/razorpay
POST /payments/:id/refund
GET /inventory
PATCH /inventory/:variantId
POST /inventory/adjustments
POST /shipping/shipments
GET /shipping/shipments/:id
POST /returns
GET /returns
PATCH /returns/:id/status
GET /admin/dashboard
GET /admin/analytics
GET /admin/audit-logs
SEO endpoints:
GET /admin/seo
PATCH /admin/seo/pages/:id
PATCH /admin/seo/products/:id
PATCH /admin/seo/collections/:id
POST /admin/seo/redirects
DELETE /admin/seo/redirects/:id
GET /admin/seo/audit
GET /sitemap.xml
GET /robots.txt
Adapt endpoints to existing conventions.
For EVERY endpoint document:
Method.
URL.
Authentication.
Permission.
Request schema.
Response schema.
Validation failures.
Business-rule failures.
Status codes.
Rate limits.
Idempotency.
Cache behavior.
Use Zod or an equivalent validator.
Example success:
{
"success": true,
"data": {},
"meta": {}
}
Example error:
{
"success": false,
"error": {
"code": "VALIDATION_ERROR",
"message": "The submitted information is invalid.",
"details": []
}
}
Never return internal secrets or stack traces.
23. SECURITY & DDOS RESILIENCE
Implement layered security.
Authentication
Verify Clerk tokens server-side.
Validate issuer and token.
Handle invalid/revoked sessions.
Protect sensitive sessions.
Authorization
Deny by default.
Enforce RBAC on backend.
Validate resource ownership.
Prevent IDOR.
Prevent privilege escalation.
Application security
Secure headers.
Strict CORS allowlist.
CSRF protection where applicable.
Input validation.
Output encoding.
NoSQL injection prevention.
XSS prevention.
SSRF protection.
Secure uploads.
Request size limits.
Safe error handling.
Dependency scanning.
Abuse protection
Rate limiting.
Search throttling.
Checkout throttling.
Upload throttling.
Admin endpoint throttling.
Request timeouts.
Abuse monitoring.
Edge/WAF protection where available.
Do not claim complete DDoS immunity.
Secrets
No secrets in Git.
No secrets in NEXT_PUBLIC variables.
Use environment variables or managed secrets.
Separate development/staging/production.
Validate required values at startup.
Rotate exposed credentials.
Audit logs
Record:
Product changes.
Price changes.
Inventory changes.
Order transitions.
Refunds.
Permission changes.
Settings changes.
Security events.
Never log passwords, payment secrets, full card details, or unnecessary personal information.
24. PERFORMANCE & OPTIMIZATION
Frontend
Optimize images using Cloudinary.
AVIF/WebP.
Responsive image sizes.
Lazy-load below-fold media.
Prioritize hero media.
Set image dimensions.
Use blur placeholders appropriately.
Split bundles.
Lazy-load heavy components.
Optimize fonts.
Minimize unnecessary JavaScript.
Prevent layout shifts.
Avoid blocking animation work.
Showroom
Compress 3D assets.
Optimize textures.
Load models on demand.
Respect device capabilities.
Avoid excessive simultaneous rendering.
Clean up animation resources.
Provide fallbacks.
Backend
Proper indexes.
No N+1 queries.
Lean queries where suitable.
Projections.
Pagination.
Connection pooling.
Appropriate caching.
Slow-query monitoring.
Performance targets
These are targets to measure, not guarantees:
LCP ≤ 2.5 seconds.
INP ≤ 200 milliseconds.
CLS ≤ 0.1.
Cached API p95 target below 100 ms.
Normal API p95 target below 300 ms.
Measure on real devices and representative networks.
25. ACCESSIBILITY & RESPONSIVE DESIGN
Support desktop, laptop, tablet, and mobile.
Implement:
Semantic HTML.
Keyboard navigation.
Visible focus.
Accessible labels.
Alt text.
Sufficient contrast.
Screen-reader support.
Accessible dialogs.
Error announcements.
Reduced motion.
Touch-friendly controls.
Mobile-friendly product selection.
No horizontal overflow.
No hover-only functionality.
26. SEO, GEO, AEO, LOCAL SEO, TECHNICAL SEO & SXO
Search visibility and conversion must be core product features.
Implement these as one integrated system, connected to actual storefront pages, product records, CMS content, and admin controls.
26.1 Traditional SEO
Keyword research
Research and map relevant search intent.
Starting keyword themes:
Informational:
Men's ethnic fashion guide.
Men's traditional outfit ideas.
Kurta styling guide for men.
Wedding outfit ideas for men.
Men's festive fashion trends.
How to choose the right kurta size.
Commercial:
Best men's ethnic wear brands.
Premium men's kurta collections.
Men's wedding ethnic outfits.
Designer kurta for men.
Men's festive wear collections.
Transactional:
Buy men's kurta online.
Shop men's ethnic wear.
Buy wedding kurta for men.
Men's festive wear online.
Shop men's ethnic fashion.
Brand:
MAYRA ETHNIC.
MAYRA men's fashion.
MAYRA ETHNIC collection.
MAYRA ETHNIC official store.
These are starting themes, not verified search-volume claims. Validate keywords using reliable research tools.
Keyword-to-page mapping
For each important page define:
Primary keyword.
Secondary keywords.
Search intent.
Title.
Meta description.
H1.
Supporting headings.
Internal links.
Canonical URL.
Applicable schema.
Avoid keyword cannibalization.
On-page SEO
Implement:
Unique title tags.
Unique meta descriptions.
Logical heading hierarchy.
Descriptive URLs.
Relevant image alt text.
Contextual internal linking.
Breadcrumbs.
Descriptive anchor text.
Canonical URLs.
Open Graph metadata.
Social metadata.
Product and collection pages must have unique metadata.
Content marketing
Create an admin-managed content system for:
Fashion guides.
Styling guides.
Wedding fashion.
Festive fashion.
Fabric guides.
Size and fit.
Care instructions.
Collection guides.
Seasonal fashion.
Support:
Drafts.
Editing.
Scheduling.
Authors.
Categories.
Tags.
Cover images.
SEO metadata.
Internal links.
Preview.
Publish/archive.
Content must be original, useful, and based on verified information.
Image SEO
Descriptive filenames.
Accurate alt text.
Correct dimensions.
Responsive images.
AVIF/WebP.
Lazy loading.
Hero prioritization.
Image sitemap where useful.
Never keyword-stuff alt text.
26.2 GEO — Generative Engine Optimization
Improve accurate brand and product discoverability in AI-powered search experiences.
Brand entity consistency
Maintain consistent verified information across:
Official website.
About page.
Contact page.
Social profiles.
Business listings.
Product catalog.
Policies.
Create a clear brand information page with:
Brand name.
Business description.
Product categories.
Official website.
Verified contact details.
Social profiles.
Shipping policy.
Return policy.
Customer support.
Never invent business history, awards, certifications, or claims.
AI-readable content
Clearly explain:
What MAYRA ETHNIC offers.
Available product categories.
Product materials where verified.
Sizes and fit.
Colors.
Product care.
Delivery.
Returns.
Customer support.
Use meaningful headings, structured information, and descriptive language.
Entity relationships
Connect:
MAYRA ETHNIC.
Men's ethnic fashion.
Products.
Categories.
Collections.
Fabrics.
Styling guides.
Policies.
Keep names and information consistent.
AI accessibility
Keep important public pages accessible without login.
Avoid accidental blocking of relevant crawlers.
Maintain canonical URLs.
Publish accurate sitemaps.
Avoid accidental noindex.
Monitor crawler access where available.
Do not promise AI citations, inclusion, or rankings. Search platforms control their own retrieval and citation behavior.
26.3 AEO — Answer Engine Optimization
Create useful, direct answers to genuine customer questions.
Topics:
Men's ethnic wear.
Wedding outfits.
Festive outfits.
Kurta sizing.
Fabric selection.
Outfit combinations.
Garment care.
Shipping.
Returns.
Payments.
Tracking.
Answer structure
For each relevant question:
Direct answer.
Short explanation.
Steps or examples where useful.
Relevant product or policy link.
FAQ CMS
Admin can:
Create questions.
Edit answers.
Categorize FAQs.
Publish/unpublish.
Assign FAQs to products or collections.
Manage support FAQs.
Structured data
Implement applicable:
Organization.
WebSite.
BreadcrumbList.
Product.
Offer.
Article.
Person, where appropriate.
LocalBusiness or suitable subtype, only where genuine and verified.
Requirements:
Schema must match visible content.
Product prices must match actual prices.
Availability must match inventory.
Ratings must be genuine.
Canonical URLs must be correct.
No fabricated structured data.
Use FAQPage markup only when appropriate under current search engine policies. Do not promise FAQ rich results.
Validate structured data with appropriate testing tools.
26.4 Local SEO
Use verified business information only.
Business details
Manage:
Business name.
Address, if applicable.
Phone.
Email.
Hours.
Website.
Social links.
Business category.
Support information.
Maintain consistent NAP information where relevant.
Google Business Profile
If the business qualifies:
Configure accurate categories.
Verified contact details.
Accurate hours.
Genuine photos.
Website link.
Relevant products/services.
Genuine review management.
Customer questions and answers.
Do not create fake locations, duplicate profiles, or misleading addresses.
Location landing pages
Create location-specific pages only when the business genuinely serves those locations and the pages provide unique value.
Do not mass-produce thin city pages.
Reputation management
Implement:
Verified purchase reviews.
Product ratings.
Moderation.
Reporting.
Admin responses.
Genuine customer feedback.
Never fabricate or purchase reviews.
Do not condition incentives on positive reviews.
Local schema
Use LocalBusiness only when applicable and verified.
Do not invent a physical showroom location.
26.5 Technical SEO
Crawlability and indexing
Implement:
robots.txt.
XML sitemap index.
Dynamic product sitemap.
Category sitemap.
Collection sitemap.
Blog sitemap.
Canonical URLs.
Redirect management.
Noindex controls.
Search engine verification support.
Only include published, canonical, indexable URLs.
Exclude:
Admin pages.
Private account pages.
Cart.
Checkout.
API routes.
Duplicate URLs.
Unpublished products.
Dynamic sitemap
Update when:
Products are published or archived.
Collections change.
Categories change.
Articles publish.
Canonical URLs change.
Use meaningful last-modified values.
URL architecture
Examples:
/shop
/shop/[product-slug]
/collections/[collection-slug]
/categories/[category-slug]
/journal
/journal/[article-slug]
Use:
Lowercase.
Hyphen-separated words.
Stable slugs.
No unnecessary parameters.
Consistent trailing slash policy.
Redirects when slugs change.
Duplicate content
Handle:
Filters.
Sorting.
Pagination.
Search.
Duplicate product paths.
Query parameters.
www/non-[www](http://www).
HTTP/HTTPS.
Define canonicalization and indexability intentionally.
Do not blindly canonicalize all filtered pages to the homepage.
Rendering
Ensure important public content is crawlable in HTML.
Use SSR/SSG/ISR appropriately.
Do not rely entirely on client-side JavaScript for essential product content and metadata.
Core Web Vitals
Measure:
LCP.
INP.
CLS.
Pay special attention to:
Cinematic hero.
GSAP.
Product images.
3D assets.
Fonts.
Mobile loading.
Technical validation
Valid JSON-LD.
Correct canonical.
Correct HTTP status.
No broken internal links.
No redirect loops.
No accidental noindex.
No important orphan pages.
No accidental private-page indexing.
Use 301 for permanent redirects and temporary redirect codes only when appropriate.
Use 404/410 according to the actual content state. Do not redirect every deleted product to the homepage.
International readiness
Prepare for future international expansion.
If multiple languages or country storefronts are introduced:
Use language-specific URLs.
Implement hreflang appropriately.
Maintain canonical relationships.
Support regional currency and content.
Avoid duplicate international pages.
Do not overengineer international SEO before required.
26.6 SXO — Search Experience Optimization
Optimize the journey from search result to purchase.
Search result experience
Clear titles.
Accurate descriptions.
Relevant images.
Consistent brand.
Descriptive collection pages.
Useful breadcrumbs.
Avoid misleading clickbait.
Landing page experience
Every SEO landing page must:
Match user search intent.
Explain the page clearly.
Present relevant products.
Have useful navigation.
Load quickly.
Work on mobile.
Provide clear next actions.
Product conversion experience
Optimize:
Product gallery.
Zoom.
Size selection.
Color selection.
Product information.
Price transparency.
Stock availability.
Delivery information.
Return policy.
Add-to-cart.
Checkout simplicity.
Never hide important costs or policies to manipulate conversion.
Mobile SXO
Prioritize:
Responsive showroom.
Touch-friendly interactions.
Fast media.
Readable typography.
Clear CTA.
Easy navigation.
Simple checkout.
No unnecessary popups.
No horizontal overflow.
Funnel analytics
Track:
Product view.
Search.
Search result click.
Collection click.
Add to cart.
Remove from cart.
Wishlist.
Checkout start.
Checkout completion.
Payment failure.
Purchase.
Return request.
Use privacy-conscious analytics.
Never send sensitive payment or personal data to analytics.
Conversion optimization
Use:
Funnel analysis.
Search analytics.
Product engagement.
Cart abandonment.
Checkout error analysis.
Mobile versus desktop comparison.
Evidence-based A/B testing.
Do not claim statistically significant results without sufficient data.
26.7 ADMIN SEO MANAGEMENT SYSTEM
Build an actual SEO module connected to the storefront.
Routes:
/admin/seo
/admin/seo/overview
/admin/seo/products
/admin/seo/collections
/admin/seo/categories
/admin/seo/pages
/admin/seo/blog
/admin/seo/redirects
/admin/seo/sitemaps
/admin/seo/structured-data
/admin/seo/local-business
/admin/seo/settings
Per-page SEO editor
Support:
SEO title.
Meta description.
Focus keyword.
Secondary keywords.
Canonical URL.
Index/follow directives.
Open Graph title.
Open Graph description.
Social image.
Applicable schema settings.
Redirect configuration.
Character guidance is editorial assistance, not a guarantee of search snippet display.
SEO preview
Show:
Search preview.
Social preview.
Canonical preview.
Indexing status.
Missing metadata.
Duplicate metadata.
Missing alt text.
Broken internal links.
Do not call an internal SEO score a Google ranking score.
Product SEO automation
When creating a product:
Suggest a slug.
Suggest a title.
Suggest a description based on verified attributes.
Suggest image alt text.
Suggest internal links.
All suggestions must be editable and reviewed before publishing.
Never publish fabricated AI-generated product claims.
SEO audit dashboard
Display verified data about:
Indexed coverage.
Sitemap status.
Crawl errors.
Missing metadata.
Duplicate metadata.
Broken links.
Redirect chains.
Structured data errors.
Canonical problems.
Page speed.
Core Web Vitals.
26.8 SEO INTEGRATIONS
Prepare modular integrations for:
Google Search Console.
Google Analytics 4.
Google Tag Manager, if needed.
Google Business Profile, if eligible.
Bing Webmaster Tools.
PageSpeed Insights.
Rich Results Test.
Schema Markup Validator.
Lighthouse.
Use secure authorization and server-side credentials where required.
Analytics outages must not break the storefront.
Never request unnecessary Google passwords.
Clearly distinguish:
Measured data.
Imported data.
Estimated data.
Unavailable data.
26.9 SEO REPORTING
Report:
Organic sessions.
Organic landing pages.
Search impressions.
Search clicks.
CTR.
Average position.
Indexed URLs.
Product organic traffic.
Collection traffic.
Branded search visibility.
Organic conversion rate.
Organic revenue.
Product discovery funnel.
Segment by:
Page.
Device.
Country.
Search query where available.
Category.
Collection.
Date range.
Document revenue attribution.
Do not treat average search position as a universal individual ranking.
26.10 SEO ACCEPTANCE CRITERIA
Traditional SEO:
Unique metadata.
Proper headings.
Clean URLs.
Internal linking.
Keyword mapping.
Useful content.
GEO:
Consistent brand entity.
Accurate product information.
Public policies.
AI-readable content.
AEO:
Useful answers.
FAQ CMS.
Valid applicable schema.
Schema matches visible content.
Local SEO:
Verified business information.
Eligible business profile.
Consistent details.
Genuine reviews.
Technical SEO:
robots.txt.
XML sitemap.
Canonicals.
Redirects.
Crawlable content.
Valid schema.
Correct indexing directives.
Private pages excluded.
SXO:
Search-intent-matched landing pages.
Fast mobile experience.
Good discovery.
Accessible interactions.
Simple checkout.
Conversion measurement.
Do not guarantee rankings, indexing, AI citations, or traffic increases.
27. ANALYTICS & BUSINESS INTELLIGENCE
Create a privacy-conscious analytics system.
Track business events:
Product views.
Search.
Cart actions.
Checkout.
Purchases.
Refunds.
Returns.
Customer acquisition.
Organic traffic.
Campaign performance.
Dashboard metrics:
Revenue.
Net sales.
Orders.
AOV.
Conversion rate.
Product performance.
Category performance.
Inventory turnover where data supports it.
Return rate.
Refund rate.
Organic revenue.
Customer retention where measurable.
Document each metric's formula, timezone, currency, and data source.
Avoid double counting and duplicate purchase events.
28. ENVIRONMENT VARIABLES
Create a documented environment variable map.
Frontend examples:
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_API_BASE_URL=
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_SITE_URL=
Backend examples:
NODE_ENV=
PORT=
MONGODB_URI=
CLERK_SECRET_KEY=
CLERK_WEBHOOK_SECRET=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
FRONTEND_URL=
CORS_ALLOWED_ORIGINS=
LOG_LEVEL=
Additional integrations may have their own variables.
Rules:
No real secrets in Git.
No secrets in NEXT_PUBLIC.
Validate mandatory variables at startup.
Separate environments.
Document every variable.
Rotate exposed keys.
29. DEPLOYMENT ARCHITECTURE
Vercel
Next.js production deployment.
Preview environments.
Environment separation.
CDN.
Domain configuration.
Build validation.
Render
Express production service.
Health checks.
Graceful shutdown.
Structured logs.
Startup validation.
Deployment verification.
Do not use artificial pings as a substitute for production availability.
MongoDB Atlas
Appropriate region.
Restricted access.
Secure credentials.
Backups.
Connection monitoring.
Index management.
Cloudinary, Clerk, Razorpay
Correct production configuration.
Separate test/live credentials.
Verify webhook configuration.
Monitor usage and provider errors.
30. HEALTH CHECKS & GRACEFUL SHUTDOWN
Implement:
GET /health/live
GET /health/ready
Liveness:
Application process is alive.
Readiness:
Required dependencies are usable.
Service can accept traffic.
Graceful shutdown:
Stop accepting new requests.
Finish in-flight requests within a bounded period.
Close database connections.
Stop background jobs safely.
Handle SIGTERM and SIGINT.
Avoid duplicate jobs.
31. BACKUP & DISASTER RECOVERY
Document:
Backup schedule.
Retention.
Restore process.
RPO.
RTO.
Credential recovery.
Media recovery considerations.
Deployment rollback.
Data corruption response.
Incident communication.
Test restoration in a non-production environment.
A backup is not proven until restored successfully.
32. MONITORING & OBSERVABILITY
Implement:
Structured logging.
Error tracking.
API latency.
Database monitoring.
Payment failure alerts.
Webhook failure alerts.
Inventory consistency alerts.
Notification failure monitoring.
Deployment monitoring.
Uptime monitoring.
Use correlation IDs.
Never log sensitive payment or personal information.
33. ACCESSIBILITY & BROWSER COMPATIBILITY
Test:
Chrome.
Edge.
Firefox.
Safari.
Android Chrome.
iOS Safari.
Support:
Keyboard navigation.
Screen readers.
Visible focus.
Semantic HTML.
Reduced motion.
Accessible dialogs.
Accessible forms.
Touch interaction.
Optional animation failures must never prevent product browsing or purchases.
34. TESTING STRATEGY
No critical feature is complete without tests.
Unit tests
Pricing.
Tax.
Discounts.
Coupons.
Inventory.
Order transitions.
Payment transitions.
Permissions.
Refunds.
SEO metadata generation.
Canonical URL generation.
Sitemap inclusion rules.
Integration tests
MongoDB.
Clerk verification.
Product APIs.
Cart.
Checkout.
Razorpay test flow.
Webhooks.
Shipping adapter.
Cloudinary authorization.
SEO metadata persistence.
Dynamic sitemap generation.
End-to-end tests
Guest visits homepage.
Guest explores showroom.
Guest opens product.
Guest selects size and color.
Guest adds item to cart.
Guest checks out.
Payment succeeds.
Order confirmation appears.
Customer views order.
Customer tracks shipment.
Also test:
Payment failure.
Duplicate webhook.
Out-of-stock checkout.
Expired coupon.
Invalid coupon.
Unauthorized admin.
Customer accessing another user's order.
Unauthorized refund.
Invalid upload.
Return request.
Refund completion.
Security tests
IDOR.
Privilege escalation.
NoSQL injection.
XSS.
CSRF where applicable.
Rate limiting.
File upload abuse.
Webhook forgery.
Duplicate payment processing.
SEO tests
Unique title and descriptions.
Canonical URL.
Robots directives.
Sitemap contents.
Noindex on private pages.
Structured data validity.
Product availability accuracy.
Redirect behavior.
Broken links.
Crawlable HTML.
Mobile usability.
Core Web Vitals.
Load tests
Measure:
API latency.
Error rate.
Database load.
Checkout throughput.
CPU.
Memory.
Recovery.
Never invent concurrent-user capacity.
Report the actual test environment and workload.
35. BUSINESS EDGE CASES
Explicitly handle:
Product unavailable while in cart.
Stock changes during checkout.
Coupon expires during checkout.
Payment succeeds but response is lost.
Duplicate webhook.
Delayed webhook.
Customer retries checkout.
Cancellation after fulfillment begins.
Partial refund.
Return after delivery.
Shipment lost.
Delivery failure.
Product archived after purchase.
Account disabled.
Admin permission revoked.
Concurrent admin edits.
Upload succeeds but DB update fails.
DB operation succeeds but notification fails.
Shipping provider unavailable.
Razorpay unavailable.
SEO slug changes.
Product removed from sitemap.
Canonical URL changes.
Analytics provider unavailable.
Define expected behavior and recovery for every scenario.
36. CONTENT & EMAIL MANAGEMENT
Create templates for:
Welcome.
Order confirmation.
Payment confirmation.
Payment failure.
Shipment dispatched.
Delivered.
Cancellation.
Return updates.
Refund updates.
Low-stock alert.
Admin notifications.
Create branded, responsive email templates.
Respect notification preferences and consent.
Also implement content management for:
Blog.
FAQs.
About.
Contact.
Policies.
Landing pages.
SEO metadata.
All public content must have proper publication status and revision handling.
37. DOCUMENTATION
Maintain:
README.md
ARCHITECTURE.md
DATABASE_SCHEMA.md
API_DOCUMENTATION.md
RBAC_MATRIX.md
CACHE_STRATEGY.md
PAYMENT_FLOW.md
INVENTORY_FLOW.md
SHIPPING_FLOW.md
SECURITY.md
ENVIRONMENT_VARIABLES.md
DEPLOYMENT.md
BACKUP_RECOVERY.md
TESTING.md
INCIDENT_RESPONSE.md
MIGRATIONS.md
SEO_STRATEGY.md
GEO_AEO_STRATEGY.md
LOCAL_SEO.md
TECHNICAL_SEO.md
SXO_STRATEGY.md
ANALYTICS_EVENTS.md
CHANGELOG.md
Documentation must reflect the actual implementation.
38. GIT SAFETY & CHANGE MANAGEMENT
Before implementation:
Inspect Git status.
Inspect branch.
Identify uncommitted changes.
Create a safe checkpoint where appropriate.
Preserve user work.
During implementation:
Focus changes.
Avoid unrelated refactoring.
Do not force-push.
Do not delete assets without verifying usage.
Do not overwrite production data.
Maintain a changelog.
Ask for confirmation before destructive actions.
39. IMPLEMENTATION EXECUTION PROTOCOL
Do not build everything in one uncontrolled operation.
Phase 0 — Complete Repository Audit
Inspect:
Full repository.
Package files.
Routes.
Components.
Existing animations.
APIs.
Database models.
Authentication.
Admin panel.
Assets.
Environment variables.
SEO metadata.
Sitemap and robots.
Git status.
Run:
Existing tests.
Type checks.
Production build.
Deliver:
Existing architecture.
Working features.
Broken features.
Missing features.
Security findings.
Performance findings.
SEO findings.
Migration risks.
Repository-specific execution plan.
Do not make destructive changes.
Phase 1 — Architecture & Foundation
Frontend/backend boundaries.
Environment validation.
MongoDB.
Clerk verification.
Error handling.
Logging.
RBAC.
API standards.
Migrations.
Testing framework.
Phase 2 — Products & Showroom
Product schemas.
Categories.
Collections.
Product APIs.
Cloudinary.
Admin product management.
Dynamic showroom integration.
Cache invalidation.
Verify original design.
Phase 3 — Customer Shopping
Product discovery.
Search.
Filters.
Product details.
Cart.
Wishlist.
Guest checkout.
Authenticated checkout.
Addresses.
Phase 4 — Orders & Inventory
Reservations.
Atomic stock updates.
Order creation.
State machines.
Admin order operations.
Customer order history.
Phase 5 — Payments
Razorpay.
Checkout.
Signature verification.
Webhooks.
Idempotency.
Refunds.
Reconciliation.
Use test credentials until verification passes.
Phase 6 — Shipping, Tax & Notifications
Shipping adapter.
Tracking.
Tax.
Invoices.
Credit notes.
Email.
Notifications.
Phase 7 — Complete Admin
Dashboard.
Customers.
Orders.
Inventory.
Payments.
Returns.
Refunds.
Coupons.
Analytics.
Staff.
Roles.
Audit logs.
Settings.
Phase 8 — SEO, GEO, AEO, Local SEO, Technical SEO & SXO
Keyword mapping.
Metadata.
Content CMS.
FAQs.
Structured data.
Robots.
Sitemaps.
Canonicals.
Redirects.
Local business data where eligible.
Search Console.
Analytics.
SEO admin.
SXO improvements.
Organic funnel tracking.
Phase 9 — Security & Performance
Security audit.
Rate limits.
Validation.
Query optimization.
Image optimization.
Animation optimization.
Accessibility.
SEO audit.
Load testing.
Phase 10 — Deployment & Verification
Staging.
Production configuration.
Backups.
Migrations.
Payment webhooks.
Health checks.
E2E tests.
Security verification.
SEO validation.
Rollback verification.
Production readiness report.
After each phase:
Run type checks.
Run relevant tests.
Run production build when appropriate.
Fix regressions.
Update documentation.
Update task status.
Report changed files.
Report remaining issues.
Do not proceed blindly when a critical phase fails.
40. PRODUCTION GO/NO-GO CHECKLIST
Do not declare production ready until all critical checks are verified.
Business
Product catalog works.
Customer checkout works.
Guest checkout works.
Authenticated checkout works.
Order management works.
Payment verification works.
Inventory remains consistent.
Shipping workflow works.
Refund workflow works.
Security
Clerk verification works.
RBAC works.
No unauthorized admin access.
No customer data leakage.
No client-trusted pricing.
No client-trusted stock.
Webhook signatures verified.
Rate limits configured.
Secrets protected.
Uploads secured.
Design
Existing showroom preserved.
Original animations work.
Mobile experience works.
Accessibility checks pass.
No major visual regressions.
SEO and discovery
Titles and descriptions are unique.
Canonicals are correct.
Robots is correct.
Sitemaps are valid.
Private routes are not indexed.
Product schema is accurate.
Structured data validates.
Important pages are crawlable.
Search Console is configured where possible.
Analytics events are verified.
Local business information is accurate where applicable.
GEO/AEO content is factual and accessible.
Reliability
Health checks pass.
Graceful shutdown works.
Backup exists.
Restore tested.
Monitoring configured.
Rollback documented.
Performance
Core Web Vitals measured.
API latency measured.
Images optimized.
Heavy assets lazy-loaded.
Showroom tested on mobile.
Testing
Unit tests pass.
Integration tests pass.
Critical E2E tests pass.
Security tests pass.
Production build passes.
If a critical item fails, report the blocker instead of declaring production readiness.
41. FINAL DELIVERY REPORT
At completion, provide:
Repository audit.
Architecture implemented.
Features completed.
Features partially completed.
Features not implemented and reasons.
Database collections and indexes.
API endpoint inventory.
Authentication and RBAC.
Payment and webhook test evidence.
Inventory consistency results.
Security findings and fixes.
Performance measurements.
SEO/GEO/AEO implementation report.
Local SEO readiness.
Technical SEO validation.
SXO and conversion findings.
Search Console and Analytics integration status.
Deployment status.
Environment variables required.
Remaining risks.
Production launch checklist.
Use explicit statuses:
Completed and tested.
Implemented but not fully tested.
Partially implemented.
Not implemented.
Blocked by credentials or external provider.
Never report successful deployment, payment, security audit, search indexing, or integration unless actually verified.
FINAL MASTER INSTRUCTION
Start with PHASE 0 — COMPLETE REPOSITORY AUDIT.
Do not immediately rewrite the application.
First understand the existing implementation, identify what already works, what is broken, what is missing, and what must be preserved.
Then produce a repository-specific implementation plan.
Implement phase by phase.
Preserve the MAYRA ETHNIC showroom identity as the highest design priority.
Build a complete, secure, high-performance, maintainable e-commerce platform with a fully functional admin system.
Integrate SEO, GEO, AEO, Local SEO, Technical SEO, and SXO directly into the architecture and admin workflows.
The final result must be a real working online fashion business platform, not simply an attractive website or a collection of disconnected features.
Never sacrifice reliability, security, factual accuracy, or the existing brand experience for speed of implementation.