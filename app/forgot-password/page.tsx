"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { btnPrimaryCls, inputCls } from "@/components/ui";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
      showToast("If registered, a reset code was sent to your email.", "info");
      setStep("reset");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Request failed",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: { email, code, newPassword },
      });
      showToast("Password reset! Please sign in.", "success");
      router.push("/login");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Reset failed",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm px-4 py-16 sm:px-6 space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-semibold tracking-tight text-text">
          {step === "request" ? "Forgot password" : "Reset password"}
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          {step === "request"
            ? "We'll send a 6-digit reset code to your email."
            : "Enter the code sent to your email and choose a new password."}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        {step === "request" ? (
          <form onSubmit={(e) => void handleRequest(e)} className="space-y-4">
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

            <button
              type="submit"
              disabled={submitting}
              className={`${btnPrimaryCls} w-full py-2.5`}
            >
              {submitting ? "Sending..." : "Send reset code"}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleReset(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-muted">
                6-digit code
              </label>
              <input
                type="text"
                required
                minLength={6}
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={`${inputCls} font-mono tracking-widest`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-muted">
                New password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`${btnPrimaryCls} w-full py-2.5`}
            >
              {submitting ? "Updating..." : "Reset password"}
            </button>
          </form>
        )}

        <div className="mt-5 border-t border-border pt-4 text-center text-xs text-text-muted">
          <Link href="/login" className="hover:text-text transition-colors">
            ← Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
