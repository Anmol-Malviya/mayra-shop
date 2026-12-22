import { Info, ShieldCheck } from "lucide-react";
import { ROLE_MATRIX } from "@/components/admin/adminNav";
import { Card, PageHeader } from "@/components/admin/AdminUI";

export default function AdminRolesPage() {
  const businessRoles = ROLE_MATRIX.filter((r) => r.namespace === "Business");
  const techRoles = ROLE_MATRIX.filter((r) => r.namespace === "Technical");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Roles &amp; Permissions"
        description="Read-only SRS v3.0 permission matrix reflecting backend RBAC enforcement in backend/src/middleware/rbac.ts."
      />

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>Strict Separation:</strong> Business roles cannot grant engineering, security-admin, or operations permissions. Dynamic role CRUD endpoints are pending backend approval (<strong>BD-017</strong>).
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#141414]">
          Business Administration Roles ({businessRoles.length})
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {businessRoles.map((r) => (
            <Card key={r.role} className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-mono text-sm font-semibold text-[#141414]">
                  <ShieldCheck className="h-4 w-4 text-mayra-orange" />
                  {r.role}
                </h3>
                <span className="rounded bg-[#FFF3EB] px-2 py-0.5 text-[10px] font-semibold uppercase text-mayra-orange">
                  Business
                </span>
              </div>
              <p className="mt-2 text-xs text-stone-600">{r.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.permissions.map((perm) => (
                  <code key={perm} className="rounded border border-[#EAE1D8] bg-[#FAF6F1] px-1.5 py-0.5 text-[10px] text-stone-700">
                    {perm}
                  </code>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#141414]">
          Technical Workspace Roles — Separated ({techRoles.length})
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {techRoles.map((r) => (
            <Card key={r.role} className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-sm font-semibold text-[#141414]">{r.role}</h3>
                <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-stone-600">
                  Technical
                </span>
              </div>
              <p className="mt-2 text-xs text-stone-600">{r.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.permissions.map((perm) => (
                  <code key={perm} className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] text-stone-600">
                    {perm}
                  </code>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
