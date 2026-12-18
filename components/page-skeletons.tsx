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
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface"
        >
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="flex flex-1 flex-col p-5 space-y-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3.5 w-full" />
            <div className="mt-auto flex items-center justify-between pt-4 border-t border-border">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 space-y-12">
      <div className="grid gap-10 lg:grid-cols-12 items-center">
        <div className="lg:col-span-7 space-y-4">
          <Skeleton className="h-6 w-40 rounded-full" />
          <Skeleton className="h-12 w-full max-w-lg" />
          <Skeleton className="h-4 w-full max-w-md" />
          <Skeleton className="h-10 w-36 rounded-lg" />
        </div>
        <div className="lg:col-span-5 flex justify-end">
          <Skeleton className="aspect-[4/5] w-full max-w-[360px] rounded-2xl" />
        </div>
      </div>
      <HomeCatalogSkeleton count={6} />
    </div>
  );
}

export function ProductDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <Skeleton className="h-4 w-32" />
      <div className="grid gap-10 lg:grid-cols-12">
        <Skeleton className="lg:col-span-6 aspect-square rounded-2xl" />
        <div className="lg:col-span-6 space-y-5">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-6 w-24" />
          </div>
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-20 w-full" />
          <div className="flex gap-3">
            <Skeleton className="h-11 w-28" />
            <Skeleton className="h-11 flex-1" />
            <Skeleton className="h-11 flex-1" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CartPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-6">
      <Skeleton className="h-8 w-44" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="lg:col-span-4 h-64 rounded-xl" />
      </div>
    </div>
  );
}

export function CheckoutPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-6">
      <Skeleton className="h-8 w-36" />
      <div className="grid gap-8 lg:grid-cols-12">
        <Skeleton className="lg:col-span-7 h-96 rounded-xl" />
        <Skeleton className="lg:col-span-5 h-80 rounded-xl" />
      </div>
    </div>
  );
}

export function OrdersRowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <Skeleton key={idx} className="h-20 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function OrdersPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-6">
      <Skeleton className="h-8 w-36" />
      <OrdersRowsSkeleton count={4} />
    </div>
  );
}

export function OrderDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}

export function ProfileCardsSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Skeleton className="h-80 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
      <Skeleton className="h-8 w-44" />
      <ProfileCardsSkeleton />
    </div>
  );
}

export function AuthCardSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="mx-auto max-w-sm px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <Skeleton className="h-6 w-40 mx-auto" />
        {Array.from({ length: fields }).map((_, idx) => (
          <Skeleton key={idx} className="h-10 w-full rounded-lg" />
        ))}
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
    </div>
  );
}
