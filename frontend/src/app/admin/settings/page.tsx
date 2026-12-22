"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { BUSINESS_DECISIONS } from "@/components/admin/adminNav";
import { Card, PageHeader, StatusBadge, btnSecondaryCls } from "@/components/admin/AdminUI";

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1").replace(/\/api\/v1\/?$/, "");

export default function AdminSettingsPage() {
  const [health, setHealth] = useState<{ status?: string; db?: string; ok?: boolean } | null>(null);
  const [checking, setChecking] = useState(false);

  const checkHealth = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch(`${API_ORIGIN}/health/ready`, { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as { status?: string; db?: string; data?: { status?: string; db?: string } } | null;
      setHealth({
        ok: res.ok,
        status: json?.data?.status ?? json?.status ?? (res.ok ? "ready" : "unavailable"),
        db: json?.data?.db ?? json?.db,
      });
    } catch {
      setHealth({ ok: false, status: "unreachable" });
    }
    setChecking(false);
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Store Settings &amp; Business Decisions"
        description="No secrets are exposed here. Policies requiring legal, tax, or business approval remain marked TBD."
        actions={
          <button type="button" onClick={() => void checkHealth()} disabled={checking} className={btnSecondaryCls}>
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
            Check API Health
          </button>
        }
      />

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-mayra-orange" />
            <div>
              <h2 className="text-sm font-semibold text-[#141414]">Backend Readiness Check</h2>
              <p className="text-xs text-stone-500">Live non-sensitive probe to <code>/health/ready</code></p>
            </div>
          </div>
          {health && (
            <StatusBadge status={health.ok ? "active" : "failed"} />
          )}
        </div>
        {health && (
          <p className="mt-3 text-xs text-stone-600">
            Status: <strong>{health.status}</strong> {health.db ? `· Database: ${health.db}` : ""}
          </p>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-[#EAE1D8] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#141414]">SRS v3.0 Business Decisions Register (BD-001–BD-024)</h2>
          <p className="text-xs text-stone-500">
            Dedicated dynamic Store Settings API is pending approval of these business decisions.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Decision Topic</th>
                <th className="px-4 py-2.5">Status / Default</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8E0]">
              {BUSINESS_DECISIONS.map((d) => (
                <tr key={d.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-mayra-orange">{d.id}</td>
                  <td className="px-4 py-2.5 font-medium text-[#141414]">{d.topic}</td>
                  <td className="px-4 py-2.5 text-stone-600">{d.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
