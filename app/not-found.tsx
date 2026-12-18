import Link from "next/link";
import { btnPrimaryCls } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center space-y-4">
      <div className="font-mono text-xs font-semibold text-text-subtle">404</div>
      <h1 className="text-xl font-semibold text-text">Page not found</h1>
      <p className="text-sm text-text-muted">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <Link href="/" className={btnPrimaryCls}>
        Back to shop
      </Link>
    </div>
  );
}
