"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { btnPrimaryCls, inputCls } from "@/components/ui";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: { name, email, password },
      });
      showToast(
        "Account created! Check your email for the 6-digit code.",
        "success",
      );
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Registration failed",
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
          Create an account
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Join Aura Shop to track orders and save your details.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-text-muted">
              Full name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ada Lovelace"
              className={inputCls}
            />
          </div>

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
              Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={inputCls}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`${btnPrimaryCls} w-full py-2.5`}
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-text-muted">
          <Link href="/login" className="hover:text-text transition-colors">
            Already have an account?
          </Link>
          <Link
            href="/verify-email"
            className="font-medium text-accent-text hover:underline"
          >
            Verify email
          </Link>
        </div>
      </div>
    </div>
  );
}
