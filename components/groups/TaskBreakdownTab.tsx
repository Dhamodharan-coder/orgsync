"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Upload, Download, Pencil, Check, X } from "lucide-react";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { taskStatusLabel, taskStatusColor } from "@/lib/utils/status";
import { getSocket } from "@/lib/socket";

const TASK_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "HOLD"] as const;
type TaskStatus = (typeof TASK_STATUSES)[number];

interface GroupMember {
  id: string;
  name: string;
  email: string;
}

interface Task {
  id: string;
  feature: string | null;
  phase: string | null;
  taskId: string | null;
  subTask: string | null;
  acceptanceCriteria: string | null;
  eta: string | null;
  comments: string | null;
  status: TaskStatus;
  assignedUserId: string | null;
  assignedUser: { id: string; name: string | null; email: string } | null;
  etd: string | null;
  atd: string | null;
}

interface Doubt {
  id: string;
  sNo: number;
  doubt: string;
  answer: string | null;
}

interface Milestone {
  id: string;
  date: string | null;
  milestone: string;
  status: string | null;
  comments: string | null;
}

interface Migration {
  id: string;
  tableName: string;
  description: string | null;
  schema: unknown;
}

interface TaskBreakdownTabProps {
  groupId: string;
  taskBoardId: string | null;
  groupMembers: GroupMember[];
  currentUserId: string;
  orgRole: string;
}

// ── Inline editable cell ──────────────────────────────────────────────────────
function EditableCell({
  value,
  onSave,
}: {
  value: string;
  onSave: (v: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (!editing) {
    return (
      <span
        className="cursor-pointer hover:text-indigo-600 group"
        onDoubleClick={() => {
          setDraft(value);
          setEditing(true);
        }}
        title="Double-click to edit"
      >
        {value || <span className="text-gray-300">—</span>}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onSave(draft);
            setEditing(false);
          }
          if (e.key === "Escape") setEditing(false);
        }}
        className="h-6 text-xs px-1 min-w-0 w-full"
      />
      <button
        onClick={() => {
          onSave(draft);
          setEditing(false);
        }}
        className="text-green-600"
      >
        <Check className="h-3.5 w-3.5" />
      </button>
      <button onClick={() => setEditing(false)} className="text-gray-400">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ── Tasks sub-tab ─────────────────────────────────────────────────────────────
function TasksSubTab({
  taskBoardId,
  groupMembers,
  canManage,
}: {
  taskBoardId: string;
  groupMembers: GroupMember[];
  canManage: boolean;
}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch(`/api/task-boards/${taskBoardId}/tasks`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks ?? []);
      }
    } catch {
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [taskBoardId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const socket = getSocket();
    socket.on("task:updated", (updated: Task) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
      );
    });
    return () => {
      socket.off("task:updated");
    };
  }, []);

  async function patchTask(id: string, data: Partial<Task>) {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...data } : t))
      );
    } catch {
      toast.error("Failed to update task");
    }
  }

  async function addTask() {
    try {
      const res = await fetch(`/api/task-boards/${taskBoardId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "NOT_STARTED" }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setTasks((prev) => [...prev, data.task]);
      toast.success("Task added");
    } catch {
      toast.error("Failed to add task");
    }
  }

  function handleExport() {
    window.open(`/api/task-boards/${taskBoardId}/tasks/export`, "_blank");
  }

  if (loading) return <Skeleton className="h-48 w-full" />;

  return (
    <div className="space-y-3">
      {canManage && (
        <div className="flex items-center gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-3.5 w-3.5 mr-1" />
            Export
          </Button>
          <Button size="sm" onClick={addTask}>
            <Plus className="h-4 w-4 mr-1" />
            Add Task
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Feature</TableHead>
              <TableHead>Task</TableHead>
              <TableHead>Task ID</TableHead>
              <TableHead>Sub Task</TableHead>
              <TableHead>Acceptance Criteria</TableHead>
              <TableHead>ETA</TableHead>
              <TableHead>Comments</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Assigned To</TableHead>
              <TableHead>ETD</TableHead>
              <TableHead>ATD</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-10 text-gray-400">
                  No tasks yet.
                </TableCell>
              </TableRow>
            ) : (
              tasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell>
                    <EditableCell
                      value={task.feature ?? ""}
                      onSave={(v) => patchTask(task.id, { feature: v })}
                    />
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={task.phase ?? ""}
                      onSave={(v) => patchTask(task.id, { phase: v })}
                    />
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={task.taskId ?? ""}
                      onSave={(v) => patchTask(task.id, { taskId: v })}
                    />
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={task.subTask ?? ""}
                      onSave={(v) => patchTask(task.id, { subTask: v })}
                    />
                  </TableCell>
                  <TableCell className="max-w-[160px]">
                    <EditableCell
                      value={task.acceptanceCriteria ?? ""}
                      onSave={(v) => patchTask(task.id, { acceptanceCriteria: v })}
                    />
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={task.eta ? new Date(task.eta).toLocaleDateString() : ""}
                      onSave={(v) => patchTask(task.id, { eta: v || null })}
                    />
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={task.comments ?? ""}
                      onSave={(v) => patchTask(task.id, { comments: v })}
                    />
                  </TableCell>
                  <TableCell>
                    <select
                      value={task.status}
                      onChange={(e) =>
                        patchTask(task.id, { status: e.target.value as TaskStatus })
                      }
                      className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed w-32 h-7 text-xs"
                      disabled={!canManage}
                    >
                      {TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {taskStatusLabel(s)}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell>
                    <select
                      value={task.assignedUserId ?? ""}
                      onChange={(e) =>
                        patchTask(task.id, { assignedUserId: e.target.value || null })
                      }
                      className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed w-32 h-7 text-xs"
                      disabled={!canManage}
                    >
                      <option value="">Unassigned</option>
                      {groupMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={task.etd ? new Date(task.etd).toLocaleDateString() : ""}
                      onSave={(v) => patchTask(task.id, { etd: v || null })}
                    />
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={task.atd ? new Date(task.atd).toLocaleDateString() : ""}
                      onSave={(v) => patchTask(task.id, { atd: v || null })}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ── Doubts sub-tab ────────────────────────────────────────────────────────────
function DoubtsSubTab({
  taskBoardId,
  canManage,
}: {
  taskBoardId: string;
  canManage: boolean;
}) {
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/task-boards/${taskBoardId}/doubts`)
      .then((r) => r.json())
      .then((d) => setDoubts(d.doubts ?? []))
      .catch(() => toast.error("Failed to load doubts"))
      .finally(() => setLoading(false));
  }, [taskBoardId]);

  async function patchDoubt(id: string, answer: string) {
    try {
      await fetch(`/api/doubts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      setDoubts((prev) =>
        prev.map((d) => (d.id === id ? { ...d, answer } : d))
      );
    } catch {
      toast.error("Failed to update");
    }
  }

  async function addDoubt() {
    try {
      const res = await fetch(`/api/task-boards/${taskBoardId}/doubts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doubt: "New doubt", sNo: doubts.length + 1 }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setDoubts((prev) => [...prev, data.doubt]);
    } catch {
      toast.error("Failed to add doubt");
    }
  }

  if (loading) return <Skeleton className="h-32 w-full" />;

  return (
    <div className="space-y-3">
      {canManage && (
        <div className="flex justify-end">
          <Button size="sm" onClick={addDoubt}>
            <Plus className="h-4 w-4 mr-1" />
            Add Doubt
          </Button>
        </div>
      )}
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">S.No</TableHead>
              <TableHead>Doubt</TableHead>
              <TableHead>Answer</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {doubts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-gray-400">
                  No doubts yet.
                </TableCell>
              </TableRow>
            ) : (
              doubts.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-mono text-xs">{d.sNo}</TableCell>
                  <TableCell className="text-sm">{d.doubt}</TableCell>
                  <TableCell>
                    <EditableCell
                      value={d.answer ?? ""}
                      onSave={(v) => patchDoubt(d.id, v)}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ── Milestones sub-tab ────────────────────────────────────────────────────────
function MilestonesSubTab({
  taskBoardId,
  canManage,
}: {
  taskBoardId: string;
  canManage: boolean;
}) {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/task-boards/${taskBoardId}/milestones`)
      .then((r) => r.json())
      .then((d) => setMilestones(d.milestones ?? []))
      .catch(() => toast.error("Failed to load milestones"))
      .finally(() => setLoading(false));
  }, [taskBoardId]);

  async function patch(id: string, data: Partial<Milestone>) {
    try {
      await fetch(`/api/milestones/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      setMilestones((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...data } : m))
      );
    } catch {
      toast.error("Failed to update");
    }
  }

  async function addMilestone() {
    try {
      const res = await fetch(`/api/task-boards/${taskBoardId}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestone: "New milestone" }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setMilestones((prev) => [...prev, data.milestone]);
    } catch {
      toast.error("Failed to add milestone");
    }
  }

  if (loading) return <Skeleton className="h-32 w-full" />;

  return (
    <div className="space-y-3">
      {canManage && (
        <div className="flex justify-end">
          <Button size="sm" onClick={addMilestone}>
            <Plus className="h-4 w-4 mr-1" />
            Add Milestone
          </Button>
        </div>
      )}
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Milestone</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Comments</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {milestones.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-gray-400">
                  No milestones yet.
                </TableCell>
              </TableRow>
            ) : (
              milestones.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <EditableCell
                      value={m.date ? new Date(m.date).toLocaleDateString() : ""}
                      onSave={(v) => patch(m.id, { date: v || null })}
                    />
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={m.milestone}
                      onSave={(v) => patch(m.id, { milestone: v })}
                    />
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={m.status ?? ""}
                      onSave={(v) => patch(m.id, { status: v })}
                    />
                  </TableCell>
                  <TableCell>
                    <EditableCell
                      value={m.comments ?? ""}
                      onSave={(v) => patch(m.id, { comments: v })}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ── Migrations sub-tab ────────────────────────────────────────────────────────
function MigrationsSubTab({
  taskBoardId,
  canManage,
}: {
  taskBoardId: string;
  canManage: boolean;
}) {
  const [migrations, setMigrations] = useState<Migration[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaModal, setSchemaModal] = useState<Migration | null>(null);

  useEffect(() => {
    fetch(`/api/task-boards/${taskBoardId}/migrations`)
      .then((r) => r.json())
      .then((d) => setMigrations(d.migrations ?? []))
      .catch(() => toast.error("Failed to load migrations"))
      .finally(() => setLoading(false));
  }, [taskBoardId]);

  if (loading) return <Skeleton className="h-32 w-full" />;

  return (
    <>
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Table Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Schema</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {migrations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-gray-400">
                  No migrations yet.
                </TableCell>
              </TableRow>
            ) : (
              migrations.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-mono text-sm">{m.tableName}</TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {m.description ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSchemaModal(m)}
                    >
                      View Schema
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Schema viewer modal */}
      {schemaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSchemaModal(null)}
          />
          <div className="relative z-50 bg-white rounded-xl shadow-xl p-6 max-w-xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {schemaModal.tableName} — Schema
              </h3>
              <button
                onClick={() => setSchemaModal(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <pre className="text-xs bg-gray-50 rounded-lg p-4 overflow-auto font-mono text-gray-800 whitespace-pre-wrap">
              {JSON.stringify(schemaModal.schema, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export function TaskBreakdownTab({
  groupId,
  taskBoardId,
  groupMembers,
  currentUserId,
  orgRole,
}: TaskBreakdownTabProps) {
  const canManage = orgRole === "MANAGER" || orgRole === "TL";

  if (!taskBoardId) {
    return (
      <div className="text-center py-16 text-gray-400">
        No task board found for this group.
      </div>
    );
  }

  return (
    <Tabs defaultValue="tasks">
      <TabsList>
        <TabsTrigger value="tasks">Tasks</TabsTrigger>
        <TabsTrigger value="doubts">Doubts</TabsTrigger>
        <TabsTrigger value="milestones">Milestones</TabsTrigger>
        <TabsTrigger value="migrations">Migrations</TabsTrigger>
      </TabsList>

      <TabsContent value="tasks">
        <TasksSubTab
          taskBoardId={taskBoardId}
          groupMembers={groupMembers}
          canManage={canManage}
        />
      </TabsContent>

      <TabsContent value="doubts">
        <DoubtsSubTab taskBoardId={taskBoardId} canManage={canManage} />
      </TabsContent>

      <TabsContent value="milestones">
        <MilestonesSubTab taskBoardId={taskBoardId} canManage={canManage} />
      </TabsContent>

      <TabsContent value="migrations">
        <MigrationsSubTab taskBoardId={taskBoardId} canManage={canManage} />
      </TabsContent>
    </Tabs>
  );
}
