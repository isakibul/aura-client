"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PackageIcon } from "@/components/icons";
import { OrdersRowsSkeleton } from "@/components/page-skeletons";
import {
  Badge,
  EmptyState,
  btnPrimaryCls,
  btnSecondaryCls,
  selectCls,
  statusTone,
} from "@/components/ui";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Order, OrderStatus, PaginationMeta } from "@/lib/types";

const FILTERS: ("ALL" | OrderStatus)[] = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export default function OrdersPage() {
  const { data: session, status: sessionStatus } = useSession();
  const authLoading = sessionStatus === "loading";
  const user = !session?.error ? (session?.user ?? null) : null;
  const { showToast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [fetched, setFetched] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>("ALL");

  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;
    const load = async () => {
      try {
        const res = await apiRequest<{ data: Order[]; meta?: PaginationMeta }>(
          `/orders?page=${page}&limit=10`,
          { auth: true },
        );
        if (active) {
          setOrders(res.data || []);
          setMeta(res.meta || null);
        }
      } catch (error) {
        if (active) {
          showToast(
            error instanceof ApiError ? error.message : "Failed to load orders",
            "error",
          );
        }
      } finally {
        if (active) setFetched(true);
      }
    };

    const timer = setTimeout(() => void load(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user, authLoading, page, showToast]);

  const loading = authLoading || (Boolean(user) && !fetched);

  const filteredOrders = useMemo(
    () =>
      statusFilter === "ALL"
        ? orders
        : orders.filter((order) => order.status === statusFilter),
    [orders, statusFilter],
  );

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <p className="text-sm text-text-muted">Sign in to view your orders.</p>
        <Link href="/login" className={btnPrimaryCls}>
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Track status and review past purchases.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "ALL" | OrderStatus)
          }
          className={selectCls}
        >
          {FILTERS.map((s) => (
            <option key={s} value={s}>
              {s === "ALL" ? "All statuses" : s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <OrdersRowsSkeleton count={4} />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={<PackageIcon className="h-5 w-5" />}
          title={
            statusFilter === "ALL"
              ? "No orders yet"
              : `No ${statusFilter.toLowerCase()} orders`
          }
          description="Your completed orders will appear here."
          action={
            <Link href="/" className={btnPrimaryCls}>
              Start shopping
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5 shadow-2xs hover:border-border-strong hover:shadow-xs transition-all"
            >
              <div>
                <div className="font-mono text-xs font-medium text-accent-text">
                  Order #{order.id}
                </div>
                <div className="mt-1 text-xs text-text-muted">
                  {order.orderItems?.length || 0} item
                  {(order.orderItems?.length || 0) === 1 ? "" : "s"} ·{" "}
                  {new Date(order.createdAt).toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Badge>COD</Badge>
                <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                <span className="font-mono text-base font-semibold text-text tabular-nums w-24 text-right">
                  ${Number(order.grandTotal).toFixed(2)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3 text-xs text-text-muted">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className={btnSecondaryCls}
          >
            Previous
          </button>
          <span>
            Page <strong className="text-text">{meta.page}</strong> of{" "}
            <strong className="text-text">{meta.totalPages}</strong>
          </span>
          <button
            type="button"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className={btnSecondaryCls}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
