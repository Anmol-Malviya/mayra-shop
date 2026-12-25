"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { clientApi } from "@/lib/clientApi";

interface AddressRecord {
  _id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export function AddressesClient() {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    line1: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: false,
  });

  const load = useCallback(async () => {
    if (!isSignedIn) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const token = await getToken();
    const res = await clientApi<AddressRecord[]>("/addresses", { token });
    if (res.ok && res.data) setAddresses(res.data);
    else setError(res.error ?? "Failed to load addresses.");
    setLoading(false);
  }, [getToken, isSignedIn]);

  useEffect(() => {
    if (isLoaded) void load();
  }, [isLoaded, load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const token = await getToken();
    const res = await clientApi<AddressRecord>("/addresses", { method: "POST", token, body: form });
    if (!res.ok) {
      setError(res.error ?? "Could not save address.");
      return;
    }
    setForm({ fullName: "", phone: "", line1: "", city: "", state: "", pincode: "", isDefault: false });
    if (res.data) {
      const created = res.data;
      setAddresses((prev) => [
        ...(created.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev),
        created,
      ]);
    } else {
      await load();
    }
  };

  const setDefault = async (id: string) => {
    setError(null);
    const prevAddresses = addresses;
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a._id === id })));
    const token = await getToken();
    const res = await clientApi(`/addresses/${id}/default`, { method: "PATCH", token });
    if (!res.ok) {
      setAddresses(prevAddresses);
      setError(res.error ?? "Could not update default address.");
    }
  };

  const remove = async (id: string) => {
    setError(null);
    const prevAddresses = addresses;
    setAddresses((prev) => prev.filter((a) => a._id !== id));
    const token = await getToken();
    const res = await clientApi(`/addresses/${id}`, { method: "DELETE", token });
    if (!res.ok) {
      setAddresses(prevAddresses);
      setError(res.error ?? "Could not delete address.");
    }
  };

  if (loading) return <p className="mt-6 text-sm text-slate-500">Loading addresses...</p>;
  if (!isSignedIn) return <p className="mt-6 text-sm text-slate-500">Please sign in to manage addresses.</p>;

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">{error}</p>
        )}
        {addresses.length === 0 ? (
          <p className="rounded-xl border border-slate-200/70 p-6 text-sm text-slate-500">
            No saved addresses yet.
          </p>
        ) : (
          addresses.map((addr) => (
            <div key={addr._id} className="rounded-xl border border-slate-200/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 break-words">
                  <p className="text-sm font-semibold text-slate-900">
                    {addr.fullName}{" "}
                    {addr.isDefault && (
                      <span className="ml-2 inline-block rounded bg-mayra-orange-soft px-1.5 py-0.5 text-[10px] font-semibold text-mayra-orange">
                        Default
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{addr.line1}</p>
                  <p className="text-xs text-slate-600">
                    {addr.city}, {addr.state} — {addr.pincode}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{addr.phone}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => setDefault(addr._id)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:border-mayra-orange/50"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(addr._id)}
                    className="rounded-lg border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleAdd} className="min-w-0 space-y-3 rounded-2xl border border-slate-200/70 p-4 text-sm sm:p-5 lg:col-span-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900">Add Address</h2>
        <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
        <input required placeholder="10-digit Mobile" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
        <input required placeholder="Address Line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
        </div>
        <input required placeholder="6-digit PIN Code" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
        <label className="flex items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="accent-mayra-orange" />
          Set as default address
        </label>
        <button type="submit" className="w-full rounded-lg bg-mayra-orange py-2 font-medium text-white hover:bg-mayra-orange-deep">
          Save Address
        </button>
      </form>
    </div>
  );
}
