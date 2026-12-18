"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ProfileCardsSkeleton } from "@/components/page-skeletons";
import { Badge, btnPrimaryCls, inputCls } from "@/components/ui";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { UserProfile } from "@/lib/types";

export default function ProfilePage() {
  const { data: session, status: sessionStatus } = useSession();
  const authLoading = sessionStatus === "loading";
  const user = !session?.error ? (session?.user ?? null) : null;
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fetched, setFetched] = useState(false);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;
    const load = async () => {
      try {
        const res = await apiRequest<UserProfile>("/users/me", { auth: true });
        if (!active) return;
        setProfile(res);
        setName(res.name || "");
        setAddress(res.address || "");
        setPhone(res.phone || "");
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          setName(user.name);
        } else {
          showToast(
            error instanceof ApiError
              ? error.message
              : "Failed to load profile",
            "error",
          );
        }
      } finally {
        if (active) setFetched(true);
      }
    };

    const timer = setTimeout(() => void load(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user, authLoading, showToast]);

  const loading = authLoading || (Boolean(user) && !fetched);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = {
        name,
        ...(address ? { address } : {}),
        ...(phone ? { phone } : {}),
      };

      const saved = profile
        ? await apiRequest<UserProfile>(`/users/${profile.id}`, {
            method: "PUT",
            body: payload,
            auth: true,
          })
        : await apiRequest<UserProfile>("/users/me", {
            method: "POST",
            body: payload,
            auth: true,
          });

      setProfile(saved);
      showToast("Profile saved", "success");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to save profile",
        "error",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await apiRequest("/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword },
        auth: true,
      });
      setCurrentPassword("");
      setNewPassword("");
      showToast("Password updated", "success");
    } catch (error) {
      showToast(
        error instanceof ApiError
          ? error.message
          : "Failed to change password",
        "error",
      );
    } finally {
      setSavingPw(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <p className="text-sm text-text-muted">
          Sign in to manage your profile.
        </p>
        <Link href="/login" className={btnPrimaryCls}>
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Manage your profile information and account password.
        </p>
      </div>

      {loading ? (
        <ProfileCardsSkeleton />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-text">Profile</h2>
              <Badge>{user?.role}</Badge>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-text-muted">
                Email
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className={`${inputCls} bg-surface-muted/60 text-text-subtle cursor-not-allowed`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-text-muted">
                Full name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-text-muted">
                Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="123 Main St"
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-text-muted">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 0100"
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className={`${btnPrimaryCls} w-full py-2.5`}
            >
              {savingProfile ? "Saving..." : "Save profile"}
            </button>
          </form>

          <form
            onSubmit={(e) => void handleChangePassword(e)}
            className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4 self-start"
          >
            <h2 className="text-sm font-semibold text-text">Change Password</h2>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-text-muted">
                Current password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-text-muted">
                New password (min 8 chars)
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
              disabled={savingPw}
              className={`${btnPrimaryCls} w-full py-2.5`}
            >
              {savingPw ? "Updating..." : "Update password"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
