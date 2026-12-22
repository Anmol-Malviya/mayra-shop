export type AdminRole =
  | "super_admin"
  | "store_manager"
  | "product_manager"
  | "inventory_manager"
  | "order_manager"
  | "finance_manager"
  | "content_manager"
  | "support_manager";

export const BUSINESS_ADMIN_ROLES: readonly string[] = [
  "super_admin",
  "store_manager",
  "product_manager",
  "inventory_manager",
  "order_manager",
  "finance_manager",
  "content_manager",
  "support_manager",
];

export interface AdminNavItem {
  label: string;
  href: string;
  icon:
    | "dashboard"
    | "products"
    | "categories"
    | "collections"
    | "orders"
    | "inventory"
    | "customers"
    | "coupons"
    | "payments"
    | "refunds"
    | "returns"
    | "shipments"
    | "content"
    | "banners"
    | "pages"
    | "seo"
    | "analytics"
    | "staff"
    | "roles"
    | "audit"
    | "settings";
  badge?: string;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/admin", icon: "dashboard" }],
  },
  {
    label: "Catalogue",
    items: [
      { label: "Products", href: "/admin/products", icon: "products" },
      { label: "Categories", href: "/admin/categories", icon: "categories" },
      { label: "Collections", href: "/admin/collections", icon: "collections" },
    ],
  },
  {
    label: "Commerce",
    items: [
      { label: "Orders", href: "/admin/orders", icon: "orders" },
      { label: "Inventory", href: "/admin/inventory", icon: "inventory" },
      { label: "Customers", href: "/admin/customers", icon: "customers" },
      { label: "Coupons", href: "/admin/coupons", icon: "coupons" },
      { label: "Payments", href: "/admin/payments", icon: "payments" },
      { label: "Refunds", href: "/admin/refunds", icon: "refunds" },
      { label: "Returns", href: "/admin/returns", icon: "returns" },
      { label: "Shipments", href: "/admin/shipments", icon: "shipments" },
    ],
  },
  {
    label: "Content",
    items: [
      { label: "CMS", href: "/admin/content", icon: "content" },
      { label: "Banners", href: "/admin/banners", icon: "banners" },
      { label: "Pages", href: "/admin/pages", icon: "pages" },
      { label: "SEO", href: "/admin/seo", icon: "seo" },
    ],
  },
  {
    label: "Insights",
    items: [{ label: "Analytics", href: "/admin/analytics", icon: "analytics" }],
  },
  {
    label: "Administration",
    items: [
      { label: "Staff", href: "/admin/staff", icon: "staff" },
      { label: "Roles & Permissions", href: "/admin/roles", icon: "roles" },
      { label: "Audit Logs", href: "/admin/audit-logs", icon: "audit" },
      { label: "Store Settings", href: "/admin/settings", icon: "settings" },
    ],
  },
];

export const ORDER_TRANSITIONS: Record<string, string[]> = {
  PENDING_PAYMENT: ["CONFIRMED", "CANCELLED", "PAYMENT_REVIEW"],
  CONFIRMED: ["PROCESSING", "CANCELLATION_REQUESTED", "PAYMENT_REVIEW"],
  PROCESSING: ["READY_TO_SHIP", "CANCELLATION_REQUESTED"],
  READY_TO_SHIP: ["SHIPPED", "CANCELLATION_REQUESTED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED", "COMPLETED"],
  CANCELLATION_REQUESTED: ["CANCELLED", "CONFIRMED", "PROCESSING"],
  RETURN_REQUESTED: ["RETURN_APPROVED", "DELIVERED"],
  RETURN_APPROVED: ["RETURNED"],
  RETURNED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
  PAYMENT_REVIEW: ["CONFIRMED", "CANCELLED"],
};

export const ORDER_STATUS_LIST = Object.keys(ORDER_TRANSITIONS);

export const ROLE_MATRIX: Array<{
  role: string;
  namespace: "Business" | "Technical";
  summary: string;
  permissions: string[];
}> = [
  {
    role: "super_admin",
    namespace: "Business",
    summary: "All 27 business permissions + read-only audit logs and ops health. No eng/security/ops write access.",
    permissions: [
      "business.* (27 permissions)",
      "security.audit.read",
      "ops.health.read",
    ],
  },
  {
    role: "store_manager",
    namespace: "Business",
    summary: "Broad catalogue, order, inventory, customer, coupon, shipping, return, CMS, SEO & analytics ops. No refunds/staff/settings.",
    permissions: [
      "business.products.{read,create,update,publish}",
      "business.inventory.{read,update}",
      "business.orders.{read,update,cancel}",
      "business.customers.{read,update}",
      "business.coupons.manage",
      "business.shipping.manage",
      "business.returns.manage",
      "business.analytics.read",
      "business.seo.{read,manage}",
      "business.content.{read,manage}",
    ],
  },
  {
    role: "product_manager",
    namespace: "Business",
    summary: "Products, variants, inventory, categories, collections, SEO and content.",
    permissions: [
      "business.products.{read,create,update,publish}",
      "business.inventory.{read,update}",
      "business.seo.{read,manage}",
      "business.content.{read,manage}",
    ],
  },
  {
    role: "inventory_manager",
    namespace: "Business",
    summary: "Stock operations, ledger, order visibility, and shipment coordination.",
    permissions: [
      "business.products.read",
      "business.inventory.{read,update}",
      "business.orders.read",
      "business.shipping.manage",
    ],
  },
  {
    role: "order_manager",
    namespace: "Business",
    summary: "Order processing, cancellation, shipping, returns, and stock read.",
    permissions: [
      "business.orders.{read,update,cancel}",
      "business.shipping.manage",
      "business.returns.manage",
      "business.inventory.read",
    ],
  },
  {
    role: "finance_manager",
    namespace: "Business",
    summary: "Payments, refunds, finance reports, exports, and analytics.",
    permissions: [
      "business.orders.read",
      "business.payments.{read,refund}",
      "business.finance.{read,export}",
      "business.analytics.read",
    ],
  },
  {
    role: "support_manager",
    namespace: "Business",
    summary: "Minimum customer/order read and return handling for support.",
    permissions: [
      "business.customers.read",
      "business.orders.read",
      "business.returns.manage",
    ],
  },
  {
    role: "content_manager",
    namespace: "Business",
    summary: "Banners, landing pages, CMS, SEO, and product read.",
    permissions: [
      "business.products.read",
      "business.content.{read,manage}",
      "business.seo.{read,manage}",
    ],
  },
  {
    role: "developer",
    namespace: "Technical",
    summary: "Separated engineering workspace (read-only docs, logs, metrics, health, deployments).",
    permissions: ["eng.{docs,logs,metrics,feature_flags,webhooks,config}.read", "ops.{health,metrics,deployments}.read"],
  },
  {
    role: "senior_dev",
    namespace: "Technical",
    summary: "Engineering lead (manage feature flags, webhook replay, staging deploy, releases).",
    permissions: ["developer + eng.{feature_flags,releases}.manage", "eng.webhooks.replay", "eng.staging.deploy", "ops.{logs,alerts}.read"],
  },
  {
    role: "security_auditor",
    namespace: "Technical",
    summary: "Read-only security audit, access reviews, and compliance inspection. Cannot alter evidence.",
    permissions: ["security.{audit,alerts,policies,access,incidents}.read", "business.staff.read", "eng/ops read"],
  },
  {
    role: "security_admin",
    namespace: "Technical",
    summary: "All 12 security.* permissions + staff/config/health/logs read.",
    permissions: ["security.* (12 permissions)", "business.staff.read", "eng.config.read", "ops.{health,logs,alerts}.read"],
  },
  {
    role: "operations_engineer",
    namespace: "Technical",
    summary: "All 13 ops.* permissions + engineering/security read monitoring.",
    permissions: ["ops.* (13 permissions)", "eng.{logs,metrics,config,webhooks}.read", "security.{alerts,incidents}.read"],
  },
];

export const BUSINESS_DECISIONS = [
  { id: "BD-001", topic: "Guest checkout", status: "Disabled until approved — TBD" },
  { id: "BD-002", topic: "Cash on Delivery (COD)", status: "Disabled until approved — TBD (env COD_ENABLED)" },
  { id: "BD-003", topic: "Shipping provider", status: "Manual adapter initially — TBD" },
  { id: "BD-004", topic: "Shipping charges", status: "Configurable — TBD" },
  { id: "BD-005", topic: "GST / tax rates", status: "Advisor-approved config — TBD" },
  { id: "BD-006", topic: "Return window", status: "Business policy — TBD" },
  { id: "BD-007", topic: "Cancellation cutoff", status: "Fulfillment-dependent — TBD" },
  { id: "BD-008", topic: "Reservation expiry", status: "Configurable — TBD" },
  { id: "BD-009", topic: "Coupon stacking", status: "Disabled by default" },
  { id: "BD-010", topic: "Guest wishlist", status: "Not supported initially" },
  { id: "BD-011", topic: "Notification provider", status: "Log stub active; select before prod — TBD" },
  { id: "BD-012/013", topic: "Support tickets / reviews", status: "P1 unless approved" },
  { id: "BD-014", topic: "Invoice requirements", status: "Tax/legal confirmation — TBD" },
  { id: "BD-015/016", topic: "International / loyalty", status: "Out of initial scope" },
  { id: "BD-017", topic: "Admin roles CRUD", status: "Pending business approval & API" },
  { id: "BD-018/019", topic: "Backup retention / RPO-RTO", status: "Operational approval — TBD" },
  { id: "BD-020", topic: "Physical store details", status: "Publish only when verified" },
  { id: "BD-021", topic: "Audit / log retention", status: "Privacy/legal review — TBD" },
  { id: "BD-022", topic: "Production release approval", status: "Policy — TBD" },
  { id: "BD-023", topic: "Incident escalation", status: "Owners/targets — TBD" },
  { id: "BD-024", topic: "Interaction design tokens", status: "Design approval — TBD" },
];
