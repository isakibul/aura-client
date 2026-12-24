"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { MapPinIcon, TagIcon } from "@/components/icons";
import { CheckoutPageSkeleton } from "@/components/page-skeletons";
import { Badge, btnPrimaryCls, btnSecondaryCls, inputCls } from "@/components/ui";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest, tokenStorage } from "@/lib/api";
import {
  CouponValidation,
  Order,
  Product,
  ShippingAddress,
  UserProfile,
} from "@/lib/types";

const FREE_SHIPPING_THRESHOLD = 100;
const FLAT_SHIPPING_FEE = 10;

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const authLoading = sessionStatus === "loading";
  const user = !session?.error ? (session?.user ?? null) : null;
  const { items, loading: cartLoading, resetLocalSession } = useCart();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<ShippingAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod] = useState<"COD">("COD");
  const [productMap, setProductMap] = useState<Record<string, Product>>({});
  const [placing, setPlacing] = useState(false);

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidation | null>(
    null,
  );
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const applySavedAddress = (addr: ShippingAddress) => {
    setSelectedAddressId(addr.id);
    setName(addr.recipientName);
    setPhone(addr.phone);
    setAddress(
      [addr.street, addr.city, addr.postalCode, addr.country]
        .filter(Boolean)
        .join(", "),
    );
  };

  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;
    const loadProfileAndAddresses = async () => {
      try {
        const [profileRes, addrRes] = await Promise.allSettled([
          apiRequest<UserProfile>("/users/me", { auth: true }),
          apiRequest<{ data: ShippingAddress[] }>("/addresses", { auth: true }),
        ]);
        if (!active) return;

        const addresses =
          addrRes.status === "fulfilled" ? addrRes.value.data || [] : [];
        setSavedAddresses(addresses);

        const defaultAddr =
          addresses.find((a) => a.isDefault) || addresses[0] || null;
        if (profileRes.status === "fulfilled") {
          setProfile(profileRes.value);
          if (!defaultAddr) {
            setName(profileRes.value.name || user.name);
            setAddress(profileRes.value.address || "");
            setPhone(profileRes.value.phone || "");
          }
        } else if (!defaultAddr) {
          setName(user.name);
        }

        if (defaultAddr) {
          applySavedAddress(defaultAddr);
        }
      } finally {
        if (active) setProfileLoaded(true);
      }
    };

    const timer = setTimeout(() => void loadProfileAndAddresses(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user, authLoading]);

  useEffect(() => {
    if (items.length === 0) return;

    let active = true;
    const loadProducts = async () => {
      const missing = items.filter((item) => !productMap[item.productId]);
      if (missing.length === 0) return;

      const results = await Promise.allSettled(
        missing.map((item) =>
          apiRequest<Product>(`/products/${item.productId}`),
        ),
      );
      if (!active) return;

      const next: Record<string, Product> = {};
      results.forEach((result) => {
        if (result.status === "fulfilled") {
          next[result.value.id] = result.value;
        }
      });

      if (Object.keys(next).length > 0) {
        setProductMap((prev) => ({ ...prev, ...next }));
      }
    };

    const timer = setTimeout(() => void loadProducts(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [items, productMap]);

  const subtotal = items.reduce((sum, item) => {
    const product = productMap[item.productId];
    return sum + (product ? Number(product.price) * item.quantity : 0);
  }, 0);

  const discount = appliedCoupon?.valid ? appliedCoupon.discount : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingFee =
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const grandTotal = discountedSubtotal + shippingFee;

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    try {
      const res = await apiRequest<CouponValidation>("/coupons/validate", {
        method: "POST",
        body: { code, subtotal },
      });
      setAppliedCoupon(res);
      showToast(
        `Promo ${res.coupon?.code || code} applied (−$${res.discount.toFixed(2)})`,
        "success",
      );
    } catch (error) {
      setAppliedCoupon(null);
      showToast(
        error instanceof ApiError ? error.message : "Invalid promo code",
        "error",
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }

    const cartSessionId = tokenStorage.getCartSessionId();
    if (!cartSessionId) {
      showToast("No active bag session", "error");
      return;
    }

    setPlacing(true);
    try {
      const profilePayload = {
        name: name.trim() || user.name,
        ...(address.trim() ? { address: address.trim() } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      };

      if (profile) {
        await apiRequest(`/users/${profile.id}`, {
          method: "PUT",
          body: profilePayload,
          auth: true,
        }).catch(() => {});
      } else {
        await apiRequest("/users/me", {
          method: "POST",
          body: profilePayload,
          auth: true,
        }).catch(() => {});
      }

      const order = await apiRequest<Order>("/orders/checkout", {
        method: "POST",
        body: {
          cartSessionId,
          shippingName: name.trim() || user.name,
          shippingPhone: phone.trim() || undefined,
          shippingAddress: address.trim() || undefined,
          paymentMethod,
          ...(appliedCoupon?.valid && appliedCoupon.coupon?.code
            ? { couponCode: appliedCoupon.coupon.code }
            : {}),
        },
        auth: true,
      });

      resetLocalSession();
      showToast("Order placed successfully!", "success");
      router.push(`/orders/${order.id}?confirmed=1`);
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Checkout failed",
        "error",
      );
    } finally {
      setPlacing(false);
    }
  };

  if (authLoading || cartLoading || (Boolean(user) && !profileLoaded)) {
    return <CheckoutPageSkeleton />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <p className="text-sm text-text-muted">Sign in to complete checkout.</p>
        <Link href="/login" className={btnPrimaryCls}>
          Sign in
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <p className="text-sm text-text-muted">Your bag is empty.</p>
        <Link href="/" className={btnPrimaryCls}>
          Return to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-text">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Confirm your delivery details and complete your order.
        </p>
      </div>

      <form
        onSubmit={(e) => void handlePlaceOrder(e)}
        className="grid gap-8 lg:grid-cols-12"
      >
        <div className="glass-card rounded-2xl p-6 space-y-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">
              Shipping Details
            </h2>
            <Link
              href="/profile"
              className="text-xs font-medium text-accent-text hover:underline"
            >
              Manage addresses
            </Link>
          </div>

          {savedAddresses.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
                <MapPinIcon className="h-3.5 w-3.5 text-accent-text" />
                Saved addresses
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {savedAddresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className={`rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? "border-accent bg-accent-soft/60"
                          : "border-border bg-surface hover:border-border-strong"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-text">
                          {addr.label}
                        </span>
                        {addr.isDefault && <Badge tone="accent">Default</Badge>}
                      </div>
                      <div className="mt-1 text-text-muted truncate">
                        {addr.recipientName} · {addr.phone}
                      </div>
                      <div className="text-text-subtle truncate">
                        {addr.street}, {addr.city}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-muted">
              Recipient name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setSelectedAddressId("");
                setName(e.target.value);
              }}
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-muted">
              Delivery address
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => {
                setSelectedAddressId("");
                setAddress(e.target.value);
              }}
              placeholder="House 12, Road 4, Dhanmondi, Dhaka"
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-muted">
              Phone number
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => {
                setSelectedAddressId("");
                setPhone(e.target.value);
              }}
              placeholder="+880 1700 000000"
              className={inputCls}
            />
          </div>

          <div className="rounded-lg border border-border bg-surface-muted/60 px-4 py-3 text-xs text-text-muted">
            Confirmation &amp; shipping updates will be sent to{" "}
            <strong className="font-mono text-text">{user.email}</strong>
          </div>

          <div className="space-y-3 border-t border-border pt-5">
            <h2 className="text-sm font-semibold text-text">Payment Method</h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-accent bg-accent-soft/60 p-4">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === "COD"}
                  readOnly
                  className="mt-1 accent-accent"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-text">
                      Cash on Delivery
                    </span>
                    <Badge tone="success">COD</Badge>
                  </div>
                  <p className="text-xs text-text-muted">
                    Pay in cash when your order arrives.
                  </p>
                </div>
              </label>

              <div
                aria-disabled="true"
                className="flex cursor-not-allowed items-start gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 opacity-60"
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="ONLINE"
                  disabled
                  className="mt-1 cursor-not-allowed"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-text-muted">
                      Online Payment
                    </span>
                    <Badge>Soon</Badge>
                  </div>
                  <p className="text-xs text-text-subtle">
                    Cards &amp; MFS checkout coming soon.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="glass-card rounded-2xl p-6 space-y-5 sticky top-24">
            <h2 className="text-sm font-semibold text-text">
              Order Summary ({items.length})
            </h2>

            <div className="space-y-3 max-h-56 overflow-y-auto pr-1 divide-y divide-border">
              {items.map((item) => {
                const product = productMap[item.productId];
                const price = product ? Number(product.price) : 0;

                return (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between text-sm pt-2.5 first:pt-0"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="truncate font-medium text-text">
                        {product?.name || item.productId}
                      </div>
                      <div className="font-mono text-xs text-text-subtle">
                        {item.quantity} × ${price.toFixed(2)}
                      </div>
                    </div>
                    <div className="font-mono font-medium text-text tabular-nums">
                      ${(price * item.quantity).toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Promo Code */}
            <div className="border-t border-border pt-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
                <TagIcon className="h-3.5 w-3.5 text-accent-text" />
                Promo code
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="WELCOME10"
                  className={`${inputCls} font-mono uppercase text-xs`}
                />
                {appliedCoupon?.valid ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput("");
                    }}
                    className={btnSecondaryCls}
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={applyingCoupon || !couponInput.trim()}
                    onClick={() => void handleApplyCoupon()}
                    className={btnSecondaryCls}
                  >
                    {applyingCoupon ? "..." : "Apply"}
                  </button>
                )}
              </div>
              {appliedCoupon?.valid && appliedCoupon.coupon && (
                <p className="text-[11px] text-accent-text">
                  Applied <strong>{appliedCoupon.coupon.code}</strong>
                  {appliedCoupon.coupon.description
                    ? ` — ${appliedCoupon.coupon.description}`
                    : ""}
                </p>
              )}
            </div>

            <div className="space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between text-text-muted">
                <span>Subtotal</span>
                <span className="font-mono text-text tabular-nums">
                  ${subtotal.toFixed(2)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-accent-text">
                  <span>Discount ({appliedCoupon?.coupon?.code})</span>
                  <span className="font-mono tabular-nums">
                    −${discount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-text-muted">
                <span>Shipping</span>
                {shippingFee === 0 ? (
                  <span className="font-medium text-accent-text">Free</span>
                ) : (
                  <span className="font-mono text-text tabular-nums">
                    ${shippingFee.toFixed(2)}
                  </span>
                )}
              </div>
              <div className="flex justify-between text-text-muted">
                <span>Payment</span>
                <span className="text-text">Cash on Delivery</span>
              </div>
              <div className="flex justify-between text-text font-semibold text-base pt-2.5 border-t border-border">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  ${grandTotal.toFixed(2)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={placing}
              className={`${btnPrimaryCls} w-full py-2.5`}
            >
              {placing ? "Placing order..." : "Place order (COD)"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
