"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PrinterIcon } from "@/components/icons";
import { OrderDetailsSkeleton } from "@/components/page-skeletons";
import { btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Order, OrderStatus, Product } from "@/lib/types";

const STEPS: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"];

export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const { addToCart, openDrawer } = useCart();
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [justConfirmed] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("confirmed") === "1"
      : false,
  );

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<Order>(`/orders/${params.id}`, {
        auth: true,
      });
      setOrder(res);
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to load order",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [params.id, showToast]);

  useEffect(() => {
    if (!params.id) return;
    const timer = setTimeout(() => void loadOrder(), 0);
    return () => clearTimeout(timer);
  }, [params.id, loadOrder]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const updated = await apiRequest<Order>(`/orders/${order.id}/cancel`, {
        method: "PATCH",
        auth: true,
      });
      setOrder(updated);
      showToast("Order cancelled", "info");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Unable to cancel order",
        "error",
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    if (!order) return;
    setReordering(true);
    try {
      let added = 0;
      for (const item of order.orderItems) {
        const product = await apiRequest<Product>(
          `/products/${item.productId}`,
        ).catch(() => null);
        if (product?.inventoryId) {
          await addToCart(product.id, product.inventoryId, item.quantity);
          added += 1;
        }
      }
      if (added > 0) {
        showToast(`Added ${added} item(s) to your bag`, "success");
        openDrawer();
      } else {
        showToast("Items from this order are currently unavailable", "error");
      }
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Reorder failed",
        "error",
      );
    } finally {
      setReordering(false);
    }
  };

  if (loading) return <OrderDetailsSkeleton />;

  if (!order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <h1 className="text-lg font-semibold text-text">Order not found</h1>
        <Link href="/orders" className={btnSecondaryCls}>
          ← Back to orders
        </Link>
      </div>
    );
  }

  const canCancel = order.status === "PENDING" || order.status === "CONFIRMED";
  const currentStepIndex = STEPS.indexOf(order.status);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text transition-colors print:hidden"
      >
        ← Back to orders
      </Link>

      {justConfirmed && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-100">
          <strong>Order confirmed!</strong> A confirmation email has been queued
          for <span className="font-mono">{order.userEmail}</span>.
        </div>
      )}

      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-2xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <div className="font-mono text-xs text-accent-text mb-1">
              #{order.id}
            </div>
            <h1 className="text-xl font-semibold text-text">Order Details</h1>
            <p className="text-xs text-text-muted mt-0.5">
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className={btnSecondaryCls}
            >
              <PrinterIcon className="h-3.5 w-3.5" />
              Invoice
            </button>
            <button
              type="button"
              onClick={() => void handleReorder()}
              disabled={reordering}
              className={btnPrimaryCls}
            >
              {reordering ? "Adding..." : "Reorder"}
            </button>
            {canCancel && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                disabled={cancelling}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium capitalize text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 disabled:opacity-50 cursor-pointer"
              >
                {cancelling ? "Cancelling..." : "Cancel order"}
              </button>
            )}
          </div>
        </div>

        {order.status === "CANCELLED" ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            This order was cancelled
            {order.cancelReason ? ` — Reason: ${order.cancelReason}` : "."}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STEPS.map((step, idx) => {
                const reached = idx <= currentStepIndex;
                return (
                  <div
                    key={step}
                    className={`rounded-xl border px-3 py-2.5 text-center text-xs font-medium ${
                      reached
                        ? "border-accent/30 bg-accent-soft text-accent-text"
                        : "border-border bg-surface-muted/40 text-text-subtle"
                    }`}
                  >
                    <div className="font-mono text-[10px] opacity-70 mb-0.5">
                      0{idx + 1}
                    </div>
                    <div>{step}</div>
                  </div>
                );
              })}
            </div>
            {(order.carrier || order.trackingNumber) && (
              <div className="rounded-xl border border-brand/25 bg-accent-soft/50 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-accent-text">
                  Shipment Tracking
                </span>
                <span className="font-mono text-text">
                  {[order.carrier, order.trackingNumber]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="rounded-xl border border-border divide-y divide-border overflow-hidden">
          {order.orderItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
            >
              <div>
                <div className="font-medium text-text">{item.productName}</div>
                <div className="font-mono text-xs text-text-subtle">
                  {item.sku} · {item.quantity} × ${Number(item.price).toFixed(2)}
                </div>
              </div>
              <div className="font-mono font-semibold text-text tabular-nums">
                ${Number(item.total).toFixed(2)}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-t border-border pt-5">
          {(order.shippingName ||
            order.shippingAddress ||
            order.shippingPhone) && (
            <div className="w-full max-w-sm rounded-xl border border-border bg-bg/50 p-4 space-y-1 text-xs">
              <div className="font-semibold text-text mb-1">
                Shipping Address
              </div>
              {order.shippingName && (
                <div className="font-medium text-text">{order.shippingName}</div>
              )}
              {order.shippingAddress && (
                <div className="text-text-muted">{order.shippingAddress}</div>
              )}
              {order.shippingPhone && (
                <div className="font-mono text-text-subtle">
                  {order.shippingPhone}
                </div>
              )}
            </div>
          )}

          <div className="w-full max-w-xs space-y-2 text-sm sm:ml-auto">
            <div className="flex justify-between text-text-muted">
              <span>Subtotal</span>
              <span className="font-mono text-text tabular-nums">
                ${Number(order.subtotal).toFixed(2)}
              </span>
            </div>
            {Number(order.discount || 0) > 0 && (
              <div className="flex justify-between text-accent-text">
                <span>
                  Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                </span>
                <span className="font-mono tabular-nums">
                  −${Number(order.discount).toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-text-muted">
              <span>Shipping</span>
              <span className="font-mono text-text tabular-nums">
                {Number(order.shippingFee || 0) === 0
                  ? "Free"
                  : `$${Number(order.shippingFee).toFixed(2)}`}
              </span>
            </div>
            <div className="flex justify-between text-text-muted">
              <span>Tax</span>
              <span className="font-mono text-text tabular-nums">
                ${Number(order.tax).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-text-muted">
              <span>Payment</span>
              <span className="text-text">
                {order.paymentMethod === "COD" || !order.paymentMethod
                  ? "Cash on Delivery"
                  : order.paymentMethod}
              </span>
            </div>
            <div className="flex justify-between text-text font-semibold text-base pt-2.5 border-t border-border">
              <span>Grand Total</span>
              <span className="font-mono tabular-nums">
                ${Number(order.grandTotal).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        description="Once cancelled, this order cannot be resumed."
        confirmLabel="Cancel order"
        loading={cancelling}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={() => {
          setConfirmCancel(false);
          void handleCancel();
        }}
      />
    </div>
  );
}
