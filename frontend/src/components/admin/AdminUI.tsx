"use client";

import React, { useEffect } from "react";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, RefreshCw, X } from "lucide-react";
import type { PaginationMeta } from "./adminApi";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#E8DFD5] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-mayra-orange">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight text-[#141414]">
          {title}
        </h1>
        {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`min-w-0 rounded-xl border border-[#EAE1D8] bg-white shadow-[0_1px_2px_rgba(20,20,20,0.03)] ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  tone = "default",
  icon,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: "default" | "accent" | "warning" | "success" | "danger";
  icon?: React.ReactNode;
}) {
  const toneClasses = {
    default: "border-[#EAE1D8] bg-white",
    accent: "border-mayra-orange/25 bg-[#FFF8F2]",
    warning: "border-amber-200/80 bg-amber-50/50",
    success: "border-emerald-200/80 bg-emerald-50/40",
    danger: "border-red-200/80 bg-red-50/40",
  };
  return (
    <div className={`min-w-0 rounded-xl border p-4 sm:p-5 ${toneClasses[tone]}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-stone-500">{label}</p>
        {icon && <span className="shrink-0 text-mayra-orange">{icon}</span>}
      </div>
      <p className="mt-2 break-words text-2xl font-semibold tracking-tight text-[#141414]">
        {value}
      </p>
      {sublabel && <p className="mt-1 text-xs text-stone-500">{sublabel}</p>}
    </div>
  );
}

const BADGE_STYLES: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  captured: "bg-emerald-50 text-emerald-700 border-emerald-200",
  processed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",

  pending: "bg-amber-50 text-amber-800 border-amber-200",
  pending_payment: "bg-amber-50 text-amber-800 border-amber-200",
  payment_review: "bg-amber-50 text-amber-800 border-amber-200",
  draft: "bg-stone-100 text-stone-700 border-stone-200",
  initiated: "bg-amber-50 text-amber-800 border-amber-200",
  requested: "bg-amber-50 text-amber-800 border-amber-200",
  cancellation_requested: "bg-amber-50 text-amber-800 border-amber-200",
  return_requested: "bg-amber-50 text-amber-800 border-amber-200",

  processing: "bg-orange-50 text-mayra-orange border-orange-200",
  ready_to_ship: "bg-orange-50 text-mayra-orange border-orange-200",
  label_created: "bg-orange-50 text-mayra-orange border-orange-200",
  shipped: "bg-sky-50 text-sky-700 border-sky-200",
  dispatched: "bg-sky-50 text-sky-700 border-sky-200",
  in_transit: "bg-sky-50 text-sky-700 border-sky-200",
  out_for_delivery: "bg-sky-50 text-sky-700 border-sky-200",
  authorized: "bg-sky-50 text-sky-700 border-sky-200",
  partially_refunded: "bg-purple-50 text-purple-700 border-purple-200",
  return_approved: "bg-sky-50 text-sky-700 border-sky-200",
  returned: "bg-stone-100 text-stone-700 border-stone-200",

  cancelled: "bg-red-50 text-red-700 border-red-200",
  failed: "bg-red-50 text-red-700 border-red-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  disputed: "bg-red-50 text-red-700 border-red-200",
  suspended: "bg-red-50 text-red-700 border-red-200",
  deactivated: "bg-stone-100 text-stone-600 border-stone-200",
  deleted: "bg-stone-100 text-stone-500 border-stone-200",
  archived: "bg-stone-100 text-stone-600 border-stone-200",
  inactive: "bg-stone-100 text-stone-600 border-stone-200",
  refunded: "bg-stone-100 text-stone-700 border-stone-200",
  rto: "bg-red-50 text-red-700 border-red-200",
};

export function StatusBadge({ status }: { status?: string | null }) {
  const key = (status ?? "unknown").toLowerCase();
  const cls = BADGE_STYLES[key] ?? "bg-stone-100 text-stone-700 border-stone-200";
  const label = (status ?? "Unknown").replaceAll("_", " ");
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${cls}`}
    >
      {label}
    </span>
  );
}

export function ToastBanner({
  feedback,
  onDismiss,
}: {
  feedback: { type: "ok" | "err"; text: string } | null;
  onDismiss: () => void;
}) {
  if (!feedback) return null;
  const ok = feedback.type === "ok";
  return (
    <div
      role="status"
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
        ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {ok ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
        )}
        <p className="min-w-0 break-words">{feedback.text}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <div className="flex min-w-0 items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span className="break-words">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#DDD2C6] bg-[#FFFBF7] px-6 py-12 text-center">
      <p className="text-sm font-semibold text-[#141414]">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-xs text-stone-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 w-full animate-pulse rounded-lg bg-[#EFE8E0]" />
      ))}
    </div>
  );
}

export function Pagination({
  meta,
  onPage,
}: {
  meta: PaginationMeta;
  onPage: (page: number) => void;
}) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE1D8] px-4 py-3 text-xs text-stone-600">
      <span>
        Page <strong>{meta.page}</strong> of <strong>{meta.totalPages}</strong> · {meta.total} records
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={meta.page <= 1}
          onClick={() => onPage(meta.page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#DED4CA] bg-white px-2.5 py-1.5 font-medium text-stone-700 hover:border-mayra-orange/50 disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <button
          type="button"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPage(meta.page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#DED4CA] bg-white px-2.5 py-1.5 font-medium text-stone-700 hover:border-mayra-orange/50 disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  maxWidth = "max-w-xl",
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px] sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90svh] w-full ${maxWidth} flex-col overflow-hidden rounded-2xl border border-[#EAE1D8] bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#EAE1D8] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#141414]">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-stone-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shrink-0 rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  destructive = false,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} maxWidth="max-w-md">
      <p className="text-sm text-stone-600">{message}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="rounded-lg border border-[#DED4CA] bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${
            destructive
              ? "bg-red-600 hover:bg-red-700"
              : "bg-mayra-orange hover:bg-mayra-orange-deep"
          }`}
        >
          {busy ? "Working..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-stone-700">
        {label}
        {required && <span className="ml-0.5 text-mayra-orange">*</span>}
      </span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-stone-400">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full min-w-0 rounded-lg border border-[#DED4CA] bg-white px-3 py-2 text-sm text-[#141414] outline-none transition placeholder:text-stone-400 focus:border-mayra-orange focus:ring-2 focus:ring-mayra-orange/15 disabled:bg-stone-50 disabled:text-stone-500";

export const btnPrimaryCls =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-mayra-orange px-4 py-2 text-sm font-medium text-white transition hover:bg-mayra-orange-deep disabled:cursor-not-allowed disabled:opacity-50";

export const btnSecondaryCls =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#DED4CA] bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:border-mayra-orange/50 hover:text-[#141414] disabled:cursor-not-allowed disabled:opacity-50";
