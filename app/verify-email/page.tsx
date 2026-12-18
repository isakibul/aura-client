"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { btnPrimaryCls, inputCls } from "@/components/ui";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";

export default function VerifyEmailPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("email") || ""
      : "",
  );
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/auth/verify-email", {
        method: "POST",
        body: { email, code },
      });
      showToast("Email verified! You can now sign in.", "success");
      router.push("/login");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Verification failed",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      showToast("Enter your email address first", "error");
      return;
    }
    setResending(true);
    try {
      await apiRequest("/auth/resend-verification", {
        method: "POST",
        body: { email },
      });
      showToast("Verification code resent", "success");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to resend code",
        "error",
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm px-4 py-16 sm:px-6 space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-semibold tracking-tight text-text">
          Verify your email
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Enter the 6-digit verification code we sent to your inbox.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <form onSubmit={(e) => void handleVerify(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-muted">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ada@example.com"
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-muted">
              Verification code
            </label>
            <input
              type="text"
              required
              minLength={6}
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className={`${inputCls} font-mono tracking-widest`}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`${btnPrimaryCls} w-full py-2.5`}
          >
            {submitting ? "Verifying..." : "Verify email"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-text-muted">
          <button
            type="button"
            disabled={resending}
            onClick={() => void handleResend()}
            className="font-medium text-accent-text hover:underline cursor-pointer"
          >
            {resending ? "Sending..." : "Resend code"}
          </button>
          <Link href="/login" className="hover:text-text transition-colors">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
