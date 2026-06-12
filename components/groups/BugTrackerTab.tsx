"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Upload, Download, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AddBugDialog } from "@/components/groups/AddBugDialog";
import { bugStatusLabel, bugStatusColor } from "@/lib/utils/status";
import { getSocket } from "@/lib/socket";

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
  avatarUrl?: string;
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

interface BugTrackerTabProps {
  groupId: string;
  sprintBoardId: string | null;
  groupMembers: GroupMember[];
  currentUserId: string;
  orgRole: string;
}

export function BugTrackerTab({
  groupId,
  sprintBoardId,
  groupMembers,
  currentUserId,
  orgRole,
}: BugTrackerTabProps) {
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [filterUser, setFilterUser] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const canManage = orgRole === "MANAGER" || orgRole === "TL";

  const fetchBugs = useCallback(async () => {
    if (!sprintBoardId) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`/api/sprint-boards/${sprintBoardId}/bugs`);
      if (res.ok) {
        const data = await res.json();
        setBugs(data.bugs ?? []);
      }
    } catch {
      toast.error("Failed to load bugs");
    } finally {
      setLoading(false);
    }
  }, [sprintBoardId]);

  useEffect(() => {
    fetchBugs();
  }, [fetchBugs]);

  // Socket real-time updates
  useEffect(() => {
    const socket = getSocket();
    socket.connect();

    socket.on("bug:updated", (updated: Bug) => {
      setBugs((prev) =>
        prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b))
      );
    });

    socket.on("bug:status_changed", ({ id, status }: { id: string; status: BugStatus }) => {
      setBugs((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status } : b))
      );
    });

    return () => {
      socket.off("bug:updated");
      socket.off("bug:status_changed");
    };
  }, []);

  async function handleStatusChange(bugId: string, status: BugStatus) {
    try {
      const res = await fetch(`/api/bugs/${bugId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed");
      setBugs((prev) =>
        prev.map((b) => (b.id === bugId ? { ...b, status } : b))
      );
      toast.success("Status updated");
    } catch {
      toast.error("Failed to update status");
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !sprintBoardId) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`/api/bugs/import?sprintBoardId=${sprintBoardId}`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Failed");
      toast.success("Bugs imported");
      fetchBugs();
    } catch {
      toast.error("Failed to import bugs");
    }
    e.target.value = "";
  }

  function handleExport() {
    if (!sprintBoardId) return;
    window.open(`/api/bugs/export?sprintBoardId=${sprintBoardId}`, "_blank");
  }

  // Visibility: MEMBER sees only their assigned bugs
  const visibleBugs = canManage
    ? bugs
    : bugs.filter((b) => b.assignedUserId === currentUserId);

  const filteredBugs = visibleBugs.filter((b) => {
    if (filterUser && b.assignedUserId !== filterUser) return false;
    if (filterStatus && b.status !== filterStatus) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
      </div>
    );
  }

  if (!sprintBoardId) {
    return (
      <div className="text-center py-16 text-gray-400">
        No sprint board found for this group.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1">
          <Filter className="h-4 w-4 text-gray-400 shrink-0" />
          <select
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed w-44 h-8 text-xs"
          >
            <option value="">All assignees</option>
            {groupMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed w-40 h-8 text-xs"
          >
            <option value="">All statuses</option>
            {BUG_STATUSES.map((s) => (
              <option key={s} value={s}>
                {bugStatusLabel(s)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {canManage && (
            <>
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleImport}
                />
                <Button variant="outline" size="sm">
                  <Upload className="h-3.5 w-3.5 mr-1" />
                  Import
                </Button>
              </label>

              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-3.5 w-3.5 mr-1" />
                Export
              </Button>

              <Button size="sm" onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Add Bug
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bug ID</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Repositories</TableHead>
              <TableHead>Migration</TableHead>
              <TableHead>Test Cases</TableHead>
              <TableHead>Purge</TableHead>
              <TableHead>Assigned To</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredBugs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-gray-400">
                  No bugs found.
                </TableCell>
              </TableRow>
            ) : (
              filteredBugs.map((bug) => (
                <TableRow key={bug.id}>
                  <TableCell className="font-mono text-xs font-medium">
                    {bug.bugId}
                  </TableCell>
                  <TableCell className="text-sm">{bug.branchName ?? "—"}</TableCell>
                  <TableCell>
                    {canManage ? (
                      <select
                        value={bug.status}
                        onChange={(e) =>
                          handleStatusChange(bug.id, e.target.value as BugStatus)
                        }
                        className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed w-36 h-7 text-xs"
                      >
                        {BUG_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {bugStatusLabel(s)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Badge className={`text-xs ${bugStatusColor(bug.status)}`}>
                        {bugStatusLabel(bug.status)}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {bug.repositories.map((r) => (
                        <Badge key={r} variant="outline" className="text-xs">
                          {r}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-gray-500 max-w-[140px] truncate">
                    {bug.migrationCommands ?? "—"}
                  </TableCell>
                  <TableCell className="text-xs text-gray-500 max-w-[140px] truncate">
                    {bug.testCases ?? "—"}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`text-xs font-medium ${
                        bug.purgeBranch ? "text-red-600" : "text-gray-400"
                      }`}
                    >
                      {bug.purgeBranch ? "Yes" : "No"}
                    </span>
                  </TableCell>
                  <TableCell>
                    {bug.assignedUser ? (
                      <div className="flex items-center gap-1.5">
                        <Avatar className="h-6 w-6">
                          <AvatarImage
                            src={bug.assignedUser.avatarUrl ?? undefined}
                            alt={bug.assignedUser.name ?? ""}
                          />
                          <AvatarFallback className="text-xs">
                            {(bug.assignedUser.name ?? bug.assignedUser.email)
                              .charAt(0)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs text-gray-700">
                          {bug.assignedUser.name ?? bug.assignedUser.email}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">Unassigned</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {canManage && (
        <AddBugDialog
          sprintBoardId={sprintBoardId}
          groupMembers={groupMembers}
          open={addOpen}
          onOpenChange={setAddOpen}
          onBugAdded={(bug) => setBugs((prev) => [...prev, bug])}
        />
      )}
    </div>
  );
}
