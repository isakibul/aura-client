"use client";

import Image from "next/image";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { btnPrimaryCls, inputCls } from "@/components/ui";
import { useToast } from "@/context/toast-context";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        throw new Error(
          res.code && res.code !== "credentials"
            ? res.code
            : res.error === "CredentialsSignin"
              ? "Invalid credentials or unverified account"
              : res.error,
        );
      }

      showToast("Signed in successfully", "success");
      const rawCallback =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("callbackUrl")
          : null;
      const safeCallback =
        rawCallback && rawCallback.startsWith("/") && !rawCallback.startsWith("//")
          ? rawCallback
          : "/";
      router.push(safeCallback);
      router.refresh();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Invalid credentials",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm px-4 py-16 sm:px-6 space-y-6">
      <div className="flex flex-col items-center text-center">
        <Image
          src="/logo.jpg"
          alt="Aura Shop"
          width={40}
          height={40}
          unoptimized
          className="h-10 w-10 rounded-xl object-cover ring-1 ring-border mb-3"
        />
        <h1 className="text-xl font-semibold tracking-tight text-text">
          Sign in to Aura Shop
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Welcome back! Enter your details below.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-muted">
              Email address
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-text-muted">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-accent-text hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`${inputCls} pr-14`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-text-subtle hover:text-text cursor-pointer"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`${btnPrimaryCls} w-full py-2.5`}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-5 border-t border-border pt-4 text-center text-xs text-text-muted">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-medium text-accent-text hover:underline"
          >
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
