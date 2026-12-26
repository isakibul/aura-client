"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { MapPinIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { ProfileCardsSkeleton } from "@/components/page-skeletons";
import { Badge, btnPrimaryCls, btnSecondaryCls, inputCls } from "@/components/ui";
import { showToast } from "@/lib/toast";
import { ApiError, apiRequest } from "@/lib/api";
import { ShippingAddress, UserProfile } from "@/lib/types";

export default function ProfilePage() {
  const {
    data: session,
    status: sessionStatus,
    update: updateSession,
  } = useSession();
  const authLoading = sessionStatus === "loading";
  const user = !session?.error ? (session?.user ?? null) : null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [addresses, setAddresses] = useState<ShippingAddress[]>([]);
  const [fetched, setFetched] = useState(false);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  // New shipping address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrRecipient, setAddrRecipient] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrPostal, setAddrPostal] = useState("");
  const [addrCountry, setAddrCountry] = useState("Bangladesh");
  const [addrDefault, setAddrDefault] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);

  const loadAddresses = useCallback(async () => {
    try {
      const res = await apiRequest<{ data: ShippingAddress[] }>("/addresses", {
        auth: true,
      });
      setAddresses(res.data || []);
    } catch {
      // ignore
    }
  }, []);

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
        setAddrRecipient(res.name || user.name);
        setAddrPhone(res.phone || "");
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          setName(user.name);
          setAddrRecipient(user.name);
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

    const timer = setTimeout(() => {
      void load();
      void loadAddresses();
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user, authLoading, showToast, loadAddresses]);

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
      if (saved.name && saved.name !== session?.user?.name) {
        await updateSession({ name: saved.name });
      }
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

  const handleCreateAddress = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      await apiRequest("/addresses", {
        method: "POST",
        body: {
          label: addrLabel,
          recipientName: addrRecipient,
          phone: addrPhone,
          street: addrStreet,
          city: addrCity,
          postalCode: addrPostal || null,
          country: addrCountry,
          isDefault: addrDefault,
        },
        auth: true,
      });
      setAddrStreet("");
      setAddrCity("");
      setAddrPostal("");
      setAddrDefault(false);
      setShowAddrForm(false);
      showToast("Address added", "success");
      await loadAddresses();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to add address",
        "error",
      );
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    try {
      await apiRequest(`/addresses/${id}`, {
        method: "PUT",
        body: { isDefault: true },
        auth: true,
      });
      showToast("Default address updated", "success");
      await loadAddresses();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to update address",
        "error",
      );
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await apiRequest(`/addresses/${id}`, { method: "DELETE", auth: true });
      showToast("Address removed", "info");
      await loadAddresses();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to delete address",
        "error",
      );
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
          Manage your profile, saved shipping addresses, and password.
        </p>
      </div>

      {loading ? (
        <ProfileCardsSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="glass-card rounded-2xl p-6 space-y-4"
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
                  className={`${inputCls} text-text-subtle opacity-70 cursor-not-allowed`}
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
                  placeholder="+880 1700 000000"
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
              className="glass-card rounded-2xl p-6 space-y-4 self-start"
            >
              <h2 className="text-sm font-semibold text-text">
                Change Password
              </h2>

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

          {/* Saved Shipping Addresses */}
          <section className="glass-card rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MapPinIcon className="h-4 w-4 text-accent-text" />
                <h2 className="text-sm font-semibold text-text">
                  Saved Shipping Addresses
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddrForm((v) => !v)}
                className={btnSecondaryCls}
              >
                <PlusIcon className="h-3.5 w-3.5" />
                {showAddrForm ? "Close" : "Add address"}
              </button>
            </div>

            {showAddrForm && (
              <form
                onSubmit={(e) => void handleCreateAddress(e)}
                className="rounded-xl border border-border bg-surface/60 p-4 space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-text-muted">
                      Label
                    </label>
                    <input
                      type="text"
                      required
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Home / Office"
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-text-muted">
                      Recipient
                    </label>
                    <input
                      type="text"
                      required
                      value={addrRecipient}
                      onChange={(e) => setAddrRecipient(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-text-muted">
                      Phone
                    </label>
                    <input
                      type="text"
                      required
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="block text-xs font-medium text-text-muted">
                      Street address
                    </label>
                    <input
                      type="text"
                      required
                      value={addrStreet}
                      onChange={(e) => setAddrStreet(e.target.value)}
                      placeholder="House 12, Road 4, Dhanmondi"
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-text-muted">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      placeholder="Dhaka"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3 items-end">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-text-muted">
                      Postal code
                    </label>
                    <input
                      type="text"
                      value={addrPostal}
                      onChange={(e) => setAddrPostal(e.target.value)}
                      placeholder="1209"
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-text-muted">
                      Country
                    </label>
                    <input
                      type="text"
                      required
                      value={addrCountry}
                      onChange={(e) => setAddrCountry(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-text-muted pb-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addrDefault}
                      onChange={(e) => setAddrDefault(e.target.checked)}
                      className="accent-accent h-3.5 w-3.5"
                    />
                    Set as default
                  </label>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingAddr}
                    className={btnPrimaryCls}
                  >
                    {savingAddr ? "Saving..." : "Save address"}
                  </button>
                </div>
              </form>
            )}

            {addresses.length === 0 ? (
              <p className="text-xs text-text-muted">
                No saved addresses yet. Add one for faster checkout.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="rounded-xl border border-border bg-surface/60 p-4 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-text">
                          {addr.label}
                        </span>
                        {addr.isDefault && <Badge tone="accent">Default</Badge>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => void handleSetDefaultAddress(addr.id)}
                            className="text-accent-text hover:underline cursor-pointer"
                          >
                            Make default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteAddress(addr.id)}
                          aria-label="Delete address"
                          className="rounded p-1 text-text-subtle hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-text font-medium">
                      {addr.recipientName}
                    </div>
                    <div className="text-text-muted">
                      {addr.street}, {addr.city}
                      {addr.postalCode ? ` ${addr.postalCode}` : ""},{" "}
                      {addr.country}
                    </div>
                    <div className="font-mono text-text-subtle">
                      {addr.phone}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
