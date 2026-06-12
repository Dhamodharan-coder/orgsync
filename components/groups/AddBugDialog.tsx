"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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

interface GroupMember {
  id: string;
  name: string;
  email: string;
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
  assignedUser: { id: string; name: string | null; email: string; avatarUrl: string | null } | null;
}

interface AddBugDialogProps {
  sprintBoardId: string;
  groupMembers: GroupMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBugAdded: (bug: Bug) => void;
}

export function AddBugDialog({
  sprintBoardId,
  groupMembers,
  open,
  onOpenChange,
  onBugAdded,
}: AddBugDialogProps) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    bugId: "",
    branchName: "",
    status: "YET_TO_START" as BugStatus,
    repositories: "",
    migrationCommands: "",
    testCases: "",
    purgeBranch: false,
    assignedUserId: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        bugId: form.bugId.trim(),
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

      const res = await fetch(`/api/sprint-boards/${sprintBoardId}/bugs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to add bug");
      }

      const data = await res.json();
      toast.success("Bug added");
      onBugAdded(data.bug);
      onOpenChange(false);
      setForm({
        bugId: "",
        branchName: "",
        status: "YET_TO_START",
        repositories: "",
        migrationCommands: "",
        testCases: "",
        purgeBranch: false,
        assignedUserId: "",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add bug");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Bug</DialogTitle>
          <DialogDescription>Track a new bug in this sprint.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="bug-id">Bug ID</Label>
              <Input
                id="bug-id"
                placeholder="BUG-001"
                value={form.bugId}
                onChange={(e) => setForm((f) => ({ ...f, bugId: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bug-branch">Branch Name</Label>
              <Input
                id="bug-branch"
                placeholder="fix/login-bug"
                value={form.branchName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, branchName: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bug-status">Status</Label>
            <select
              id="bug-status"
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.value as BugStatus }))
              }
              className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {BUG_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {bugStatusLabel(s)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bug-repos">
              Repositories{" "}
              <span className="text-gray-400 font-normal">(comma-separated)</span>
            </Label>
            <Input
              id="bug-repos"
              placeholder="api-service, frontend"
              value={form.repositories}
              onChange={(e) =>
                setForm((f) => ({ ...f, repositories: e.target.value }))
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bug-migration">Migration Commands</Label>
            <Textarea
              id="bug-migration"
              placeholder="npx prisma migrate deploy…"
              value={form.migrationCommands}
              onChange={(e) =>
                setForm((f) => ({ ...f, migrationCommands: e.target.value }))
              }
              rows={2}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bug-tests">Test Cases</Label>
            <Textarea
              id="bug-tests"
              placeholder="1. Login with valid credentials…"
              value={form.testCases}
              onChange={(e) =>
                setForm((f) => ({ ...f, testCases: e.target.value }))
              }
              rows={2}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              id="bug-purge"
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-indigo-600"
              checked={form.purgeBranch}
              onChange={(e) =>
                setForm((f) => ({ ...f, purgeBranch: e.target.checked }))
              }
            />
            <Label htmlFor="bug-purge">Purge Branch</Label>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bug-assign">Assigned To</Label>
            <select
              id="bug-assign"
              value={form.assignedUserId}
              onChange={(e) =>
                setForm((f) => ({ ...f, assignedUserId: e.target.value }))
              }
              className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">Unassigned</option>
              {groupMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding…" : "Add Bug"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
