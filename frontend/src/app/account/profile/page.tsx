"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import { ArrowLeft, CheckCircle2, LogOut, User as UserIcon } from "lucide-react";
import { Navbar } from "@/components/showroom/Navbar";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

export default function ProfilePage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!isLoaded || !isSignedIn) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadProfile() {
      try {
        setLoading(true);
        const token = await getToken();
        const res = await fetch(`${API_BASE}/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const json = (await res.json()) as {
            data?: { name?: string; phone?: string; avatar?: string; email?: string; role?: string };
          };
          if (!cancelled && json.data) {
            setName(json.data.name ?? "");
            setPhone(json.data.phone ?? "");
            setAvatar(json.data.avatar ?? "");
            setEmail(json.data.email ?? user?.primaryEmailAddress?.emailAddress ?? "");
            setRole(json.data.role ?? "");
          }
        } else if (!cancelled) {
          setName([user?.firstName, user?.lastName].filter(Boolean).join(" "));
          setEmail(user?.primaryEmailAddress?.emailAddress ?? "");
          setAvatar(user?.imageUrl ?? "");
        }
      } catch {
        if (!cancelled) setError("Could not load profile details.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, getToken, user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const token = await getToken();
      const payload: Record<string, string> = {};
      if (name.trim()) payload.name = name.trim();
      if (phone.trim()) payload.phone = phone.trim();
      if (avatar.trim()) payload.avatar = avatar.trim();

      const res = await fetch(`${API_BASE}/users/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Failed to update profile.");
      } else {
        setSuccess("Profile updated successfully.");
      }
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 transition hover:text-mayra-orange"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Account
        </Link>

        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">Account</p>
            <h1 className="mt-1 text-3xl font-semibold text-slate-900">Profile Management</h1>
          </div>
          {role && (
            <span className="rounded-md border border-mayra-orange/25 bg-[#FFF3EB] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-mayra-orange">
              {role.replaceAll("_", " ")}
            </span>
          )}
        </div>

        {!isLoaded || loading ? (
          <div className="mt-8 rounded-xl border border-slate-200 p-8 text-sm text-slate-500">
            Loading profile...
          </div>
        ) : !isSignedIn ? (
          <div className="mt-8 rounded-xl border border-slate-200 p-8 text-center">
            <p className="text-sm text-slate-600">Please sign in to manage your profile.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-6 rounded-xl border border-slate-200/80 p-6 sm:p-8">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-50 text-mayra-orange">
                {avatar || user?.imageUrl ? (
                  <img
                    src={avatar || user?.imageUrl}
                    alt={name || "Profile"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-7 w-7" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-slate-900">{name || "Your Profile"}</p>
                <p className="truncate text-sm text-slate-500">{email}</p>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {success}
              </div>
            )}

            <div>
              <label htmlFor="profile-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-mayra-orange"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                disabled
                className="mt-2 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Phone Number
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-mayra-orange"
              />
            </div>

            <div>
              <label htmlFor="profile-avatar" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Avatar Image URL
              </label>
              <input
                id="profile-avatar"
                type="url"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="https://..."
                className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-mayra-orange"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-mayra-orange px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#e04400] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={() => void signOut({ redirectUrl: "/" })}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-red-600 transition hover:bg-red-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
