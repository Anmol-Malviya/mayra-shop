"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Pencil, Plus, Search, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { adminApi, buildQuery, formatDate } from "@/components/admin/adminApi";
import {
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingSkeleton,
  Modal,
  PageHeader,
  StatusBadge,
  ToastBanner,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from "@/components/admin/AdminUI";

interface StaffMember {
  _id: string;
  clerkUserId: string;
  email: string;
  name?: string;
  avatar?: string;
  roles: string[];
  status: "active" | "suspended" | "deactivated";
  creator?: string | null;
  createdAt: string;
}

interface RoleOption {
  name: string;
  namespace: "Business" | "Technical";
  permissionCount: number;
  permissions: string[];
}

interface CandidateUser {
  _id: string;
  clerkUserId: string;
  name: string;
  email: string;
  status: string;
  isStaff: boolean;
}

function formatRoleLabel(role: string): string {
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function AdminStaffPage() {
  const { getToken } = useAuth();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roleOptions, setRoleOptions] = useState<RoleOption[]>([]);
  const [candidates, setCandidates] = useState<CandidateUser[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Assign modal state
  const [assignOpen, setAssignOpen] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [manualClerkId, setManualClerkId] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [assignRoles, setAssignRoles] = useState<string[]>([]);
  const [assignStatus, setAssignStatus] = useState<"active" | "suspended" | "deactivated">("active");
  const [assignReason, setAssignReason] = useState("");
  const [assignBusy, setAssignBusy] = useState(false);

  // Edit modal state
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [editRoles, setEditRoles] = useState<string[]>([]);
  const [editStatus, setEditStatus] = useState<"active" | "suspended" | "deactivated">("active");
  const [editReason, setEditReason] = useState("");
  const [editBusy, setEditBusy] = useState(false);

  // Remove confirmation state
  const [removing, setRemoving] = useState<StaffMember | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const businessRoles = roleOptions.filter((r) => r.namespace === "Business");
  const technicalRoles = roleOptions.filter((r) => r.namespace === "Technical");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({
      search: search || undefined,
      status: statusFilter || undefined,
    });
    const [staffRes, rolesRes] = await Promise.all([
      adminApi<StaffMember[]>(`/admin/staff${qs}`, { token }),
      adminApi<RoleOption[]>("/admin/staff/roles", { token }),
    ]);

    if (!staffRes.ok) {
      setError(staffRes.error ?? "Failed to load staff members.");
    } else {
      setStaff(staffRes.data ?? []);
    }

    if (rolesRes.ok && rolesRes.data) {
      setRoleOptions(rolesRes.data);
    }
    setLoading(false);
  }, [getToken, search, statusFilter]);

  const loadCandidates = useCallback(
    async (query: string) => {
      const token = await getToken();
      const qs = buildQuery({ search: query || undefined });
      const res = await adminApi<CandidateUser[]>(`/admin/staff/candidates${qs}`, { token });
      if (res.ok && res.data) {
        setCandidates(res.data);
      }
    },
    [getToken],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (assignOpen) {
      void loadCandidates(candidateSearch);
    }
  }, [assignOpen, candidateSearch, loadCandidates]);

  function toggleRole(list: string[], setList: (next: string[]) => void, role: string) {
    setList(list.includes(role) ? list.filter((r) => r !== role) : [...list, role]);
  }

  function openAssignModal() {
    setSelectedUserId("");
    setManualClerkId("");
    setManualEmail("");
    setAssignRoles([]);
    setAssignStatus("active");
    setAssignReason("");
    setCandidateSearch("");
    setAssignOpen(true);
  }

  function openEditModal(member: StaffMember) {
    setEditing(member);
    setEditRoles([...member.roles]);
    setEditStatus(member.status);
    setEditReason("");
  }

  async function handleAssignSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (assignRoles.length === 0) {
      setFeedback({ type: "err", text: "Please select at least one role." });
      return;
    }
    if (!selectedUserId && (!manualClerkId.trim() || !manualEmail.trim())) {
      setFeedback({
        type: "err",
        text: "Select an existing user or enter both Clerk User ID and Email.",
      });
      return;
    }

    setAssignBusy(true);
    const token = await getToken();
    const body = selectedUserId
      ? {
          userId: selectedUserId,
          roles: assignRoles,
          status: assignStatus,
          reason: assignReason.trim() || undefined,
        }
      : {
          clerkUserId: manualClerkId.trim(),
          email: manualEmail.trim(),
          roles: assignRoles,
          status: assignStatus,
          reason: assignReason.trim() || undefined,
        };

    const res = await adminApi<StaffMember>("/admin/staff/assign", {
      method: "POST",
      token,
      body,
    });
    setAssignBusy(false);

    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to assign role." });
      return;
    }

    setAssignOpen(false);
    setFeedback({
      type: "ok",
      text: `Roles assigned to ${res.data?.email ?? "user"}.`,
    });
    void load();
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (editRoles.length === 0) {
      setFeedback({ type: "err", text: "At least one role must remain assigned." });
      return;
    }

    setEditBusy(true);
    const token = await getToken();
    const res = await adminApi<StaffMember>(`/admin/staff/${editing._id}/roles`, {
      method: "PATCH",
      token,
      body: {
        roles: editRoles,
        status: editStatus,
        reason: editReason.trim() || undefined,
      },
    });
    setEditBusy(false);

    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to update staff roles." });
      return;
    }

    setEditing(null);
    setFeedback({ type: "ok", text: `Updated roles for ${editing.email}.` });
    void load();
  }

  async function handleRemoveConfirm() {
    if (!removing) return;
    setRemoveBusy(true);
    const token = await getToken();
    const res = await adminApi<{ removed: boolean }>(`/admin/staff/${removing._id}`, {
      method: "DELETE",
      token,
    });
    setRemoveBusy(false);

    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to remove staff member." });
      return;
    }

    const email = removing.email;
    setRemoving(null);
    setFeedback({ type: "ok", text: `Removed staff access for ${email}.` });
    void load();
  }

  function renderRoleCheckboxes(
    selected: string[],
    setSelected: (next: string[]) => void,
  ) {
    return (
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-mayra-orange">
            Business Roles
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {businessRoles.map((r) => (
              <label
                key={r.name}
                className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                  selected.includes(r.name)
                    ? "border-mayra-orange bg-[#FFF8F2] text-[#141414]"
                    : "border-[#EAE1D8] bg-white text-stone-700 hover:border-mayra-orange/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(r.name)}
                  onChange={() => toggleRole(selected, setSelected, r.name)}
                  className="h-3.5 w-3.5 accent-[#E85D04]"
                />
                <span className="font-medium">{formatRoleLabel(r.name)}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
            Technical Roles (Separated)
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {technicalRoles.map((r) => (
              <label
                key={r.name}
                className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                  selected.includes(r.name)
                    ? "border-stone-800 bg-stone-50 text-[#141414]"
                    : "border-[#EAE1D8] bg-white text-stone-700 hover:border-stone-400"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(r.name)}
                  onChange={() => toggleRole(selected, setSelected, r.name)}
                  className="h-3.5 w-3.5 accent-stone-800"
                />
                <span className="font-medium">{formatRoleLabel(r.name)}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Staff Management"
        description="View all staff members and assign business or technical roles (Super Admin only). All role changes are logged in auditLogs and securityEvents."
        actions={
          <>
            <Link href="/admin/roles" className={btnSecondaryCls}>
              <ShieldCheck className="h-4 w-4" />
              Role Matrix
            </Link>
            <button type="button" onClick={openAssignModal} className={btnPrimaryCls}>
              <UserPlus className="h-4 w-4" />
              Assign Role
            </button>
          </>
        }
      />

      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            className={`${inputCls} pl-9`}
            placeholder="Search name, email, role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className={`${inputCls} sm:w-44`}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="deactivated">Deactivated</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5">
            <LoadingSkeleton rows={5} />
          </div>
        ) : staff.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No staff members found"
              description="Assign a role to any synced user to grant business admin, developer, security, or operations access."
              action={
                <button type="button" onClick={openAssignModal} className={btnPrimaryCls}>
                  <Plus className="h-4 w-4" />
                  Assign First Role
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-4 py-3">Clerk User ID</th>
                  <th className="px-4 py-3">Assigned Roles</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Added</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E8E0]">
                {staff.map((m) => (
                  <tr key={m._id} className="hover:bg-[#FFFBF7]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#141414]">{m.name || "Admin User"}</div>
                      <div className="text-stone-500">{m.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600">
                        {m.clerkUserId}
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {m.roles.map((role) => {
                          const isTech = technicalRoles.some((t) => t.name === role);
                          return (
                            <span
                              key={role}
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                isTech
                                  ? "border-stone-300 bg-stone-100 text-stone-700"
                                  : "border-mayra-orange/25 bg-[#FFF3EB] text-mayra-orange"
                              }`}
                            >
                              {formatRoleLabel(role)}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="px-4 py-3 text-stone-500">{formatDate(m.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DED4CA] bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:border-mayra-orange/50 hover:text-[#141414]"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setRemoving(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Revoke
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Assign Role Modal */}
      <Modal
        open={assignOpen}
        title="Assign Role to User"
        description="Pick a synced user or enter a Clerk User ID + email manually. Only Super Admin can assign roles."
        onClose={() => setAssignOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-5">
          <div className="space-y-3 rounded-xl border border-[#EAE1D8] bg-[#FFFBF7] p-4">
            <Field label="Search Synced Users">
              <input
                type="search"
                className={inputCls}
                placeholder="Search by name, email, or Clerk ID..."
                value={candidateSearch}
                onChange={(e) => setCandidateSearch(e.target.value)}
              />
            </Field>
            <Field label="Select User">
              <select
                className={inputCls}
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">-- Enter Clerk ID &amp; Email manually below --</option>
                {candidates.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name ? `${u.name} — ` : ""}
                    {u.email} ({u.isStaff ? "Already Staff" : "Customer"})
                  </option>
                ))}
              </select>
            </Field>

            {!selectedUserId && (
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <Field label="Clerk User ID" required>
                  <input
                    className={inputCls}
                    placeholder="user_2abc..."
                    value={manualClerkId}
                    onChange={(e) => setManualClerkId(e.target.value)}
                  />
                </Field>
                <Field label="Email" required>
                  <input
                    type="email"
                    className={inputCls}
                    placeholder="staff@mayraethnic.com"
                    value={manualEmail}
                    onChange={(e) => setManualEmail(e.target.value)}
                  />
                </Field>
              </div>
            )}
          </div>

          {renderRoleCheckboxes(assignRoles, setAssignRoles)}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Account Status">
              <select
                className={inputCls}
                value={assignStatus}
                onChange={(e) =>
                  setAssignStatus(e.target.value as "active" | "suspended" | "deactivated")
                }
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="deactivated">Deactivated</option>
              </select>
            </Field>
            <Field label="Audit Reason" hint="Recorded in auditLogs">
              <input
                className={inputCls}
                placeholder="e.g., Onboarding product manager"
                value={assignReason}
                onChange={(e) => setAssignReason(e.target.value)}
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EAE1D8] pt-4">
            <button
              type="button"
              onClick={() => setAssignOpen(false)}
              className={btnSecondaryCls}
            >
              Cancel
            </button>
            <button type="submit" disabled={assignBusy} className={btnPrimaryCls}>
              {assignBusy ? "Assigning..." : "Assign Selected Roles"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Roles Modal */}
      <Modal
        open={Boolean(editing)}
        title={`Edit Roles — ${editing?.name || editing?.email || ""}`}
        description={editing?.email}
        onClose={() => setEditing(null)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleEditSubmit} className="space-y-5">
          {renderRoleCheckboxes(editRoles, setEditRoles)}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Status">
              <select
                className={inputCls}
                value={editStatus}
                onChange={(e) =>
                  setEditStatus(e.target.value as "active" | "suspended" | "deactivated")
                }
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="deactivated">Deactivated</option>
              </select>
            </Field>
            <Field label="Audit Reason">
              <input
                className={inputCls}
                placeholder="e.g., Added developer access"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EAE1D8] pt-4">
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" disabled={editBusy} className={btnPrimaryCls}>
              {editBusy ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Revoke Staff Confirmation */}
      <ConfirmDialog
        open={Boolean(removing)}
        title="Revoke Staff Access"
        message={`Remove all admin and technical roles from ${removing?.email ?? "this user"}? They will revert to a standard customer account.`}
        confirmLabel="Revoke Access"
        destructive
        busy={removeBusy}
        onConfirm={() => void handleRemoveConfirm()}
        onClose={() => setRemoving(null)}
      />
    </div>
  );
}
