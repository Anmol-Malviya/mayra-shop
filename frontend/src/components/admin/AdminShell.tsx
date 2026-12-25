"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { ProfileMenu } from "@/components/shared/ProfileMenu";
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  FolderTree,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Menu,
  Package,
  RotateCcw,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  Undo2,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { adminApi } from "./adminApi";
import { ADMIN_NAV_GROUPS, BUSINESS_ADMIN_ROLES, type AdminNavItem } from "./adminNav";

const ICON_MAP: Record<AdminNavItem["icon"], React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  dashboard: LayoutDashboard,
  products: Package,
  categories: FolderTree,
  collections: Layers,
  orders: ShoppingBag,
  inventory: Boxes,
  customers: Users,
  coupons: Tag,
  payments: CreditCard,
  refunds: Undo2,
  returns: RotateCcw,
  shipments: Truck,
  content: FileText,
  banners: ImageIcon,
  pages: FileText,
  seo: Globe,
  analytics: BarChart3,
  staff: UserCog,
  roles: ShieldCheck,
  audit: ScrollText,
  settings: Settings,
};

interface MeResponse {
  _id?: string;
  email?: string;
  name?: string;
  role?: string;
}

function resolveBreadcrumb(pathname: string): string {
  if (pathname === "/admin") return "Dashboard";
  const parts = pathname.replace(/^\/admin\/?/, "").split("/").filter(Boolean);
  return parts
    .map((seg) => (seg.length > 18 ? `${seg.slice(0, 8)}…` : seg.replaceAll("-", " ")))
    .map((seg) => seg.charAt(0).toUpperCase() + seg.slice(1))
    .join(" / ");
}

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authState, setAuthState] = useState<"checking" | "allowed" | "denied" | "error">("checking");
  const [role, setRole] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");

  const verifyAccess = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setAuthState("denied");
      setRole("");
      return;
    }
    setAuthState("checking");
    setAuthError("");
    const token = await getToken();
    const me = await adminApi<MeResponse>("/users/me", { token });
    if (me.ok && me.data?.role) {
      if (BUSINESS_ADMIN_ROLES.includes(me.data.role)) {
        setRole(me.data.role);
        setAuthState("allowed");
      } else {
        setRole(me.data.role);
        setAuthState("denied");
      }
      return;
    }
    if (me.status === 401 || me.status === 403) {
      setAuthError(me.error ?? "Access denied.");
      setAuthState("denied");
      return;
    }
    // Fallback probe if /users/me profile doc is not synced yet
    const probe = await adminApi("/admin/analytics/overview?preset=today", { token });
    if (probe.ok) {
      setRole("super_admin");
      setAuthState("allowed");
    } else if (probe.status === 401 || probe.status === 403) {
      setAuthError(probe.error ?? "Admin privileges are required.");
      setAuthState("denied");
    } else {
      setAuthError(me.error ?? probe.error ?? "Could not verify admin session.");
      setAuthState("error");
    }
  }, [getToken, isLoaded, isSignedIn]);

  useEffect(() => {
    void verifyAccess();
  }, [verifyAccess]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (!isLoaded || (isSignedIn && authState === "checking")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6F1] px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E8DFD5] border-t-mayra-orange" />
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500">
            Verifying Admin Access
          </p>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6F1] px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-[#EAE1D8] bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#171412]">
            <ShieldCheck className="h-6 w-6 text-mayra-orange" strokeWidth={1.75} />
          </div>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-mayra-orange">
            MAYRA ETHNIC
          </p>
          <h1 className="mt-1 text-xl font-semibold text-[#141414]">Super Admin Console</h1>
          <p className="mt-2 text-sm text-stone-500">
            Sign in with your authorized Clerk account. Backend RBAC verifies active role permissions on every request.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <SignInButton mode="modal">
              <button
                type="button"
                className="w-full rounded-lg bg-mayra-orange px-4 py-2.5 text-sm font-medium text-white transition hover:bg-mayra-orange-deep"
              >
                Sign In to Continue
              </button>
            </SignInButton>
            <Link
              href="/"
              className="w-full rounded-lg border border-[#DED4CA] px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (authState === "denied" || authState === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6F1] px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-[#EAE1D8] bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <ShieldCheck className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-[#141414]">
            {authState === "error" ? "Verification Unavailable" : "Access Denied"}
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            {authError ||
              `Your signed-in role (${role || "customer"}) does not have permission to access Business Administration.`}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => void verifyAccess()}
              className="rounded-lg bg-mayra-orange px-4 py-2 text-sm font-medium text-white hover:bg-mayra-orange-deep"
            >
              Retry Check
            </button>
            <Link
              href="/"
              className="rounded-lg border border-[#DED4CA] px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Go to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sidebarContent = (isMobile: boolean) => {
    const compact = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-[#171412] text-stone-200">
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4">
          <Link href="/admin" className={`flex min-w-0 items-center gap-2.5 ${compact ? "mx-auto" : ""}`}>
            <img
              src="/brand/mayra-logo.png"
              alt="MAYRA ETHNIC"
              className="h-9 w-auto shrink-0 object-contain"
            />
            {!compact && (
              <span className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-mayra-orange">
                Admin
              </span>
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav aria-label="Admin Navigation" className="thin-gray-scrollbar flex-1 overflow-y-auto px-2.5 py-4">
          <div className="space-y-5">
            {ADMIN_NAV_GROUPS.map((group) => (
              <div key={group.label}>
                {!compact && (
                  <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-500">
                    {group.label}
                  </p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = ICON_MAP[item.icon];
                    const active = isNavActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={compact ? item.label : undefined}
                        className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${
                          compact ? "justify-center" : ""
                        } ${
                          active
                            ? "bg-mayra-orange text-white shadow-sm"
                            : "text-stone-300 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                        {!compact && <span className="truncate">{item.label}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          {!isMobile && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-2.5 py-2 text-xs text-stone-400 transition hover:bg-white/10 hover:text-white"
            >
              {compact ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <>
                  <ChevronLeft className="h-4 w-4" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          )}
          {isMobile && (
            <Link
              href="/"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-stone-200 hover:bg-white/10"
            >
              View Storefront
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF6F1] text-[#141414]">
      {/* Desktop persistent fixed sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden transition-all duration-200 lg:block ${
          sidebarCollapsed ? "w-[72px]" : "w-[248px]"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[82vw] shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main workspace column */}
      <div
        className={`flex min-h-screen min-w-0 flex-1 flex-col transition-all duration-200 ${
          sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-[248px]"
        }`}
      >
        <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between gap-3 border-b border-[#EAE1D8] bg-white/95 px-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DED4CA] bg-white text-stone-700 hover:border-mayra-orange/50 lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={2} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-mayra-orange">
                MAYRA ETHNIC · Admin
              </p>
              <p className="truncate text-sm font-semibold text-[#141414]">
                {resolveBreadcrumb(pathname)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden rounded-md border border-mayra-orange/25 bg-[#FFF3EB] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-mayra-orange sm:inline-flex">
              {role.replaceAll("_", " ")}
            </span>
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1 rounded-lg border border-[#DED4CA] bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:border-mayra-orange/50 sm:inline-flex"
            >
              Storefront
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <ProfileMenu variant="light" />
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
