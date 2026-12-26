import React from "react";
import { XIcon } from "./icons";

export const inputCls =
  "w-full rounded-none border-0 border-b border-border-strong bg-transparent px-1 py-2 text-sm text-text placeholder:text-text-subtle focus:border-brand focus:outline-none transition-colors";

export const selectCls =
  "rounded-none border-0 border-b border-border-strong bg-transparent px-1 py-2 text-sm text-text focus:border-brand focus:outline-none transition-colors cursor-pointer";

export const btnPrimaryCls =
  "inline-flex items-center justify-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium capitalize text-accent-fg hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer shadow-sm shadow-accent/20";

export const btnSecondaryCls =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-border bg-surface backdrop-blur-xs px-3.5 py-1.5 text-sm font-medium capitalize text-text hover:bg-accent hover:text-accent-fg hover:border-accent active:scale-[0.98] disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-text disabled:hover:border-border transition-all cursor-pointer";

export const btnGhostCls =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium capitalize text-text-muted hover:bg-accent hover:text-accent-fg disabled:opacity-50 transition-colors cursor-pointer";

type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info" | "accent";

const toneStyles: Record<BadgeTone, string> = {
  neutral:
    "bg-surface-muted text-text-muted border-border",
  success:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25",
  warning:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/25",
  danger:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/25",
  info:
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/25",
  accent:
    "bg-accent-soft text-accent-text border-brand/25",
};

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${toneStyles[tone]}`}
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): BadgeTone {
  switch (status) {
    case "PUBLISHED":
    case "ACTIVE":
    case "DELIVERED":
    case "In":
      return "success";
    case "PENDING":
    case "DRAFT":
    case "CONFIRMED":
      return "warning";
    case "SUPERADMIN":
      return "info";
    case "SHIPPED":
    case "ADMIN":
      return "accent";
    case "CANCELLED":
    case "SUSPENDED":
    case "Out":
      return "danger";
    default:
      return "neutral";
  }
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = "max-w-lg",
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
      />
      <div
        className={`relative z-10 w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl border border-border bg-surface-solid shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-text truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-text-muted truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-hover hover:text-text transition-colors cursor-pointer"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface/50 px-6 py-14 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-muted text-text-muted">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-text">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-text-muted">
      <span>
        Page <strong className="font-medium text-text">{page}</strong> of{" "}
        <strong className="font-medium text-text">{totalPages}</strong> ({total}{" "}
        total)
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-accent hover:text-accent-fg hover:border-accent disabled:opacity-40 disabled:hover:bg-surface disabled:hover:text-text disabled:hover:border-border transition-colors cursor-pointer"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-accent hover:text-accent-fg hover:border-accent disabled:opacity-40 disabled:hover:bg-surface disabled:hover:text-text disabled:hover:border-border transition-colors cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
