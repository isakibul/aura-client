"use client";

import { btnPrimaryCls } from "@/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center space-y-4">
      <div className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
        Something went wrong
      </div>
      <h1 className="text-xl font-semibold text-text">Unexpected error</h1>
      <p className="text-sm text-text-muted">
        {error.message || "An unexpected error occurred. Please try again."}
      </p>
      <button type="button" onClick={reset} className={btnPrimaryCls}>
        Try again
      </button>
    </div>
  );
}
