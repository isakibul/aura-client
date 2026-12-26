"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { VelocityLogo } from "@/components/icons";
import { btnPrimaryCls, inputCls } from "@/components/ui";

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="mt-auto border-t border-border bg-surface-solid/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
        {/* Brand & Trust */}
        <div className="lg:col-span-4 space-y-4">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <VelocityLogo className="h-7 w-7" />
            <span className="text-base font-semibold tracking-tight text-text">
              Velocity
            </span>
          </Link>
          <p className="text-xs text-text-muted leading-relaxed max-w-xs">
            Curated workspace hardware, studio audio, and everyday desk
            essentials with live stock reservation and fast dispatch.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-medium text-text-muted">
            <span className="rounded-md border border-border bg-surface-muted/70 px-2.5 py-1">
              Cash on Delivery
            </span>
            <span className="rounded-md border border-border bg-surface-muted/70 px-2.5 py-1">
              Express Courier
            </span>
            <span className="rounded-md border border-border bg-surface-muted/70 px-2.5 py-1">
              30-Day Returns
            </span>
          </div>
        </div>

        {/* Shop Categories */}
        <div className="lg:col-span-2 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-text">
            Categories
          </div>
          <div className="flex flex-col gap-2 text-xs text-text-muted">
            <Link
              href="/?category=input-control#catalog"
              className="hover:text-accent-text transition-colors"
            >
              Input &amp; Control
            </Link>
            <Link
              href="/?category=audio-video#catalog"
              className="hover:text-accent-text transition-colors"
            >
              Audio &amp; Video
            </Link>
            <Link
              href="/?category=power-connectivity#catalog"
              className="hover:text-accent-text transition-colors"
            >
              Power &amp; Connectivity
            </Link>
            <Link
              href="/?category=desk-architecture#catalog"
              className="hover:text-accent-text transition-colors"
            >
              Desk Architecture
            </Link>
            <Link
              href="/?deals=1#catalog"
              className="font-medium text-accent-text hover:underline"
            >
              Deals &amp; Offers
            </Link>
          </div>
        </div>

        {/* Customer Care */}
        <div className="lg:col-span-2 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-text">
            Account
          </div>
          <div className="flex flex-col gap-2 text-xs text-text-muted">
            <Link
              href="/orders"
              className="hover:text-accent-text transition-colors"
            >
              My Orders
            </Link>
            <Link
              href="/wishlist"
              className="hover:text-accent-text transition-colors"
            >
              Saved Items
            </Link>
            <Link
              href="/cart"
              className="hover:text-accent-text transition-colors"
            >
              Shopping Bag
            </Link>
            <Link
              href="/profile"
              className="hover:text-accent-text transition-colors"
            >
              Account Settings
            </Link>
          </div>
        </div>

        {/* Newsletter / First-order Promo */}
        <div className="lg:col-span-4 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-text">
            Unlock 10% Off
          </div>
          <p className="text-xs text-text-muted leading-relaxed">
            Subscribe for restock alerts, studio drops, and your welcome promo
            code.
          </p>
          {subscribed ? (
            <div className="rounded-xl border border-brand/25 bg-accent-soft px-3.5 py-2.5 text-xs text-accent-text">
              Welcome aboard! Use code{" "}
              <strong className="font-mono">WELCOME10</strong> at checkout for
              10% off.
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex items-end gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`${inputCls} text-xs`}
              />
              <button
                type="submit"
                className={`${btnPrimaryCls} shrink-0 px-4 py-2 text-xs`}
              >
                Join
              </button>
            </form>
          )}
        </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-2 border-t border-border pt-8 text-xs text-text-subtle sm:flex-row">
          <p>© {new Date().getFullYear()} Velocity. All rights reserved.</p>
          <p>Free shipping over $100 · Cash on Delivery · 1-Year Velocity Care</p>
        </div>
      </div>
    </footer>
  );
}
