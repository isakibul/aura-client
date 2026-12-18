import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-surface backdrop-blur-md py-12">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-3 sm:px-6">
        <div className="space-y-3">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Image
              src="/logo.jpg"
              alt="Aura Shop"
              width={28}
              height={28}
              unoptimized
              className="h-7 w-7 rounded-lg object-cover ring-1 ring-border"
            />
            <span className="text-sm font-semibold text-text">Aura Shop</span>
          </Link>
          <p className="text-xs text-text-muted leading-relaxed max-w-xs">
            Curated hardware, workspace setups, and everyday essentials with live
            inventory and fast order fulfillment.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-text">
            Shop
          </div>
          <div className="flex flex-col gap-1.5 text-xs text-text-muted">
            <Link href="/" className="hover:text-text transition-colors">
              All Products
            </Link>
            <Link href="/cart" className="hover:text-text transition-colors">
              Shopping Bag
            </Link>
            <Link href="/orders" className="hover:text-text transition-colors">
              Order History
            </Link>
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-text">
            Account
          </div>
          <div className="flex flex-col gap-1.5 text-xs text-text-muted">
            <Link href="/profile" className="hover:text-text transition-colors">
              Account Settings
            </Link>
            <Link href="/login" className="hover:text-text transition-colors">
              Sign in
            </Link>
            <Link
              href="/register"
              className="hover:text-text transition-colors"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-border px-4 pt-6 text-xs text-text-subtle sm:flex-row sm:px-6">
        <p>© {new Date().getFullYear()} Aura Shop. All rights reserved.</p>
        <p>Secure checkout · Fast dispatch</p>
      </div>
    </footer>
  );
}
