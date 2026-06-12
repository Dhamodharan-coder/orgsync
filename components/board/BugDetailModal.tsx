"use client";

import { useState } from "react";
import { toast } from "sonner";
import { X, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { bugStatusLabel } from "@/lib/utils/status";

const BUG_STATUSES = [
  "YET_TO_START",
  "IN_PROGRESS",
  "DEPLOYED_TO_DEV",
  "DEPLOYED_TO_TEST",
  "DEPLOYED_TO_STAGE",
  "DEPLOYED_TO_PROD",
  "HOLD",
  "COMPLETED",
] as const;

type BugStatus = (typeof BUG_STATUSES)[number];

interface Member {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

interface Bug {
  id: string;
  bugId: string;
  branchName: string | null;
  status: BugStatus;
  repositories: string[];
  migrationCommands: string | null;
  testCases: string | null;
  purgeBranch: boolean;
  assignedUserId: string | null;
  assignedUser: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
  } | null;
}

interface BugDetailModalProps {
  bug: Bug;
  members: Member[];
  onClose: () => void;
  onUpdated: (bug: Bug) => void;
  onDeleted: (id: string) => void;
  canManage: boolean;
}

export function BugDetailModal({
  bug,
  members,
  onClose,
  onUpdated,
  onDeleted,
  canManage,
}: BugDetailModalProps) {
  const [form, setForm] = useState({
    branchName: bug.branchName ?? "",
    status: bug.status,
    repositories: bug.repositories.join(", "),
    migrationCommands: bug.migrationCommands ?? "",
    testCases: bug.testCases ?? "",
    purgeBranch: bug.purgeBranch,
    assignedUserId: bug.assignedUserId ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        branchName: form.branchName.trim() || undefined,
        status: form.status,
        repositories: form.repositories
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean),
        migrationCommands: form.migrationCommands.trim() || undefined,
        testCases: form.testCases.trim() || undefined,
        purgeBranch: form.purgeBranch,
        assignedUserId: form.assignedUserId || undefined,
      };

      const res = await fetch(`/api/bugs/${bug.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save");

      const data = await res.json();
      toast.success("Bug updated");
      onUpdated({ ...bug, ...data.bug });
    } catch {
      toast.error("Failed to update bug");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/bugs/${bug.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      toast.success("Bug deleted");
      onDeleted(bug.id);
    } catch {
      toast.error("Failed to delete bug");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-50 bg-white rounded-xl shadow-xl w-full max-w-xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div>
            <p className="text-xs text-gray-500 font-mono">Bug</p>
            <h2 className="text-lg font-bold text-gray-900">{bug.bugId}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Branch Name</Label>
              <Input
                value={form.branchName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, branchName: e.target.value }))
                }
                placeholder="fix/issue-123"
                disabled={!canManage}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as BugStatus,
                  }))
                }
                disabled={!canManage}
                className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {BUG_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {bugStatusLabel(s)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>
              Repositories{" "}
              <span className="text-gray-400 font-normal">(comma-separated)</span>
            </Label>
            <Input
              value={form.repositories}
              onChange={(e) =>
                setForm((f) => ({ ...f, repositories: e.target.value }))
              }
              placeholder="api-service, frontend"
              disabled={!canManage}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Migration Commands</Label>
            <Textarea
              value={form.migrationCommands}
              onChange={(e) =>
                setForm((f) => ({ ...f, migrationCommands: e.target.value }))
              }
              rows={3}
              disabled={!canManage}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Test Cases</Label>
            <Textarea
              value={form.testCases}
              onChange={(e) =>
                setForm((f) => ({ ...f, testCases: e.target.value }))
              }
              rows={3}
              disabled={!canManage}
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <input
                id="modal-purge"
                type="checkbox"
                className="h-4 w-4 rounded border-gray-300 text-indigo-600"
                checked={form.purgeBranch}
                onChange={(e) =>
                  setForm((f) => ({ ...f, purgeBranch: e.target.checked }))
                }
                disabled={!canManage}
              />
              <Label htmlFor="modal-purge">Purge Branch</Label>
            </div>

            <div className="flex-1 space-y-1">
              <Label>Assigned To</Label>
              <select
                value={form.assignedUserId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, assignedUserId: e.target.value }))
                }
                disabled={!canManage}
                className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        {canManage && (
          <div className="flex items-center justify-between p-5 border-t border-gray-100">
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={deleting}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              {confirmDelete ? "Confirm Delete" : "Delete"}
            </Button>
            {confirmDelete && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            )}
            <Button size="sm" onClick={handleSave} disabled={saving}>
              <Save className="h-3.5 w-3.5 mr-1" />
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
