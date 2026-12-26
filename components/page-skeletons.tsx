import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-surface-muted ${className}`}
    />
  );
}

export function HomeCatalogSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-solid shadow-2xs"
        >
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="flex flex-1 flex-col p-4">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-14" />
            </div>
            <Skeleton className="mt-2 h-4 w-4/5" />
            <div className="mt-2 flex items-center gap-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-12" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-3.5 w-12" />
            </div>
            <div className="mt-4 pt-3 border-t border-border">
              <Skeleton className="h-9 w-full rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div>
      {/* Hero Card Skeleton */}
      <section className="mx-auto max-w-7xl px-4 pt-8 pb-12 sm:px-6 lg:pt-12 lg:pb-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 rounded-3xl border border-border bg-surface-solid/90 p-6 sm:p-10 shadow-sm">
          <div className="lg:col-span-7 space-y-5">
            <Skeleton className="h-6 w-56 rounded-full" />
            <div className="space-y-2.5">
              <Skeleton className="h-11 w-full max-w-xl" />
              <Skeleton className="h-11 w-4/5 max-w-md" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-full max-w-lg" />
              <Skeleton className="h-4 w-2/3 max-w-md" />
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Skeleton className="h-11 w-40 rounded-lg" />
              <Skeleton className="h-11 w-32 rounded-lg" />
            </div>
          </div>
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <Skeleton className="w-full max-w-[380px] aspect-[4/3] rounded-2xl" />
          </div>
        </div>
      </section>

      {/* Shop by Category Row Skeleton */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 space-y-5">
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-3.5 w-52" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface-solid p-3"
            >
              <Skeleton className="h-16 w-16 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Catalog + Filter Sidebar Skeleton */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-3.5 w-44" />
          </div>
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          <aside className="hidden lg:block lg:col-span-3 rounded-2xl border border-border bg-surface-solid p-5 space-y-5">
            <Skeleton className="h-4 w-20" />
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <Skeleton key={n} className="h-7 w-full rounded-lg" />
              ))}
            </div>
            <div className="space-y-2 border-t border-border pt-4">
              <Skeleton className="h-3.5 w-16" />
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-7 w-full rounded-lg" />
              ))}
            </div>
          </aside>
          <div className="lg:col-span-9">
            <HomeCatalogSkeleton count={6} />
          </div>
        </div>
      </section>
    </div>
  );
}

export function ProductDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 pb-24 lg:pb-12 sm:px-6 space-y-16">
      <div>
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-20" />
        </div>

        <div className="grid gap-12 lg:grid-cols-12 items-start">
          {/* Left Gallery + 3 Angle Thumbnails */}
          <div className="lg:col-span-6 space-y-3">
            <div className="rounded-3xl border border-border bg-surface-solid p-2 shadow-sm">
              <Skeleton className="aspect-square w-full rounded-2xl" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="aspect-square w-full rounded-xl" />
              ))}
            </div>
          </div>

          {/* Right Product Info */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-20 rounded-md" />
              <Skeleton className="h-6 w-24 rounded-md" />
              <Skeleton className="h-6 w-16 rounded-md" />
            </div>

            <div className="space-y-3">
              <Skeleton className="h-9 w-4/5" />
              <div className="flex items-baseline gap-3">
                <Skeleton className="h-8 w-28" />
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>

            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-2/3" />
            </div>

            {/* Qty + CTAs + Wishlist */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Skeleton className="h-11 w-28 rounded-xl" />
              <Skeleton className="h-11 flex-1 min-w-[140px] rounded-xl" />
              <Skeleton className="h-11 flex-1 min-w-[120px] rounded-xl" />
              <Skeleton className="h-11 w-11 rounded-xl" />
            </div>

            {/* Delivery Estimator Card */}
            <div className="rounded-2xl border border-border bg-surface-solid p-4 space-y-2.5">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3.5 w-64" />
            </div>

            {/* Info Tabs */}
            <div className="space-y-3 pt-2">
              <div className="flex gap-4 border-b border-border pb-2.5">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-28" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-5/6" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section Skeleton */}
      <div className="border-t border-border pt-10 space-y-5">
        <Skeleton className="h-7 w-48" />
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="rounded-2xl border border-border bg-surface-solid p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3.5 w-20" />
              </div>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3.5 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CartPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <div className="space-y-3 lg:col-span-8">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border bg-surface-solid p-4 shadow-2xs"
            >
              <div className="flex items-center gap-4 min-w-0">
                <Skeleton className="h-16 w-16 shrink-0 rounded-lg" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-4">
                <Skeleton className="h-8 w-24 rounded-lg" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-7 w-7 rounded-lg" />
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-border bg-surface-solid p-5 space-y-4 shadow-2xs">
          <Skeleton className="h-4 w-32" />
          <div className="space-y-2.5 border-y border-border py-4">
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3.5 w-16" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3.5 w-14" />
            </div>
            <div className="flex justify-between pt-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function CheckoutPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-4 w-72" />
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <div className="glass-card rounded-2xl p-6 space-y-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3.5 w-28" />
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="rounded-xl border border-border bg-surface p-3 space-y-2"
              >
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-3 w-36" />
                <Skeleton className="h-3 w-44" />
              </div>
            ))}
          </div>
          {[1, 2, 3].map((n) => (
            <div key={n} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-9 w-full rounded-none" />
            </div>
          ))}
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-4 lg:col-span-5">
          <Skeleton className="h-4 w-32" />
          <div className="space-y-3 border-b border-border pb-4">
            {[1, 2].map((n) => (
              <div key={n} className="flex items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="h-3.5 w-14" />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 flex-1 rounded-none" />
            <Skeleton className="h-9 w-20 rounded-lg" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-3.5 w-16" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function OrdersRowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border bg-surface-solid p-5 shadow-2xs"
        >
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-3 w-36" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-6 w-20 rounded-md" />
            <Skeleton className="h-5 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function OrdersPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-9 w-36 rounded-none" />
      </div>
      <OrdersRowsSkeleton count={4} />
    </div>
  );
}

export function OrderDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
      <Skeleton className="h-4 w-28" />
      <div className="rounded-2xl border border-border bg-surface-solid p-6 sm:p-8 shadow-2xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
          <div className="space-y-2">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-3 w-44" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-24 rounded-lg" />
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
        </div>

        {/* 4-Step Progress Tracker */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-11 w-full rounded-xl" />
          ))}
        </div>

        {/* Order Items */}
        <div className="space-y-3 border-t border-border pt-5">
          {[1, 2].map((n) => (
            <div key={n} className="flex items-center justify-between gap-4">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="border-t border-border pt-4 space-y-2 max-w-xs ml-auto">
          <div className="flex justify-between">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-16" />
          </div>
          <div className="flex justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-20" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileCardsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 items-start">
        {/* Profile Card */}
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-5 w-14 rounded-md" />
          </div>
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-9 w-full rounded-none" />
            </div>
          ))}
          <Skeleton className="h-10 w-full rounded-full" />
        </div>

        {/* Change Password Card */}
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <Skeleton className="h-4 w-32" />
          {[1, 2].map((n) => (
            <div key={n} className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-9 w-full rounded-none" />
            </div>
          ))}
          <Skeleton className="h-10 w-full rounded-full" />
        </div>
      </div>

      {/* Saved Shipping Addresses Card */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-8 w-28 rounded-lg" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="rounded-xl border border-border bg-surface p-4 space-y-2"
            >
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-48" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-80" />
      </div>
      <ProfileCardsSkeleton />
    </div>
  );
}

export function WishlistGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="glass-card flex flex-col overflow-hidden rounded-2xl p-2.5 space-y-3"
        >
          <Skeleton className="aspect-[4/5] w-full rounded-xl" />
          <div className="px-1.5 pb-1.5 space-y-2.5">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-16" />
            <div className="flex items-center gap-2 pt-1">
              <Skeleton className="h-9 flex-1 rounded-lg" />
              <Skeleton className="h-9 w-9 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function WishlistPageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-80" />
      </div>
      <WishlistGridSkeleton count={4} />
    </div>
  );
}

export function AuthCardSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="mx-auto max-w-sm px-4 py-16 sm:px-6 space-y-6">
      <div className="flex flex-col items-center space-y-2.5">
        <Skeleton className="h-11 w-40 rounded-lg mb-1" />
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-3.5 w-56" />
      </div>
      <div className="glass-card rounded-2xl p-6 space-y-4 shadow-sm">
        {Array.from({ length: fields }).map((_, idx) => (
          <div key={idx} className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-full rounded-none" />
          </div>
        ))}
        <Skeleton className="h-10 w-full rounded-lg" />
        <div className="border-t border-border pt-4">
          <Skeleton className="h-3.5 w-44 mx-auto" />
        </div>
      </div>
    </div>
  );
}
