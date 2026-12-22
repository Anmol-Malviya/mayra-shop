import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import { Card, PageHeader, btnSecondaryCls } from "@/components/admin/AdminUI";

export default function AdminStaffPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Staff Management"
        description="Assign and manage authorized business administrators mapped via Clerk user IDs."
      />

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="space-y-2 text-sm text-stone-700">
            <h2 className="font-semibold text-[#141414]">Backend API Pending (SRS BD-017)</h2>
            <p className="text-xs leading-relaxed text-stone-600">
              The backend currently implements customer directory endpoints (<code>/api/v1/admin/users</code>) and enforces <code>adminUsers</code> + <code>roles</code> RBAC on every request, but does <strong>not</strong> yet expose dedicated CRUD endpoints for inviting, assigning, or revoking staff role memberships.
            </p>
            <p className="text-xs leading-relaxed text-stone-600">
              In line with SRS v3.0, this page intentionally avoids mock staff data or unsafe client-side role mutations.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link href="/admin/roles" className={btnSecondaryCls}>
                View Role Matrix <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/admin/audit-logs" className={btnSecondaryCls}>
                View Audit Logs
              </Link>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
