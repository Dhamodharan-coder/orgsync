"use client";

import { useState, useEffect, useCallback } from "react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { BugDetailModal } from "@/components/board/BugDetailModal";
import { bugStatusLabel, bugStatusColor } from "@/lib/utils/status";
import { getSocket } from "@/lib/socket";

const COLUMNS = [
  { id: "YET_TO_START", label: "Yet to Start", color: "bg-gray-100" },
  { id: "IN_PROGRESS", label: "In Progress", color: "bg-blue-50" },
  { id: "DEPLOYED_TO_DEV", label: "Dev", color: "bg-orange-50" },
  { id: "DEPLOYED_TO_TEST", label: "Test", color: "bg-yellow-50" },
  { id: "DEPLOYED_TO_STAGE", label: "Staging", color: "bg-purple-50" },
  { id: "DEPLOYED_TO_PROD", label: "Prod", color: "bg-green-50" },
  { id: "HOLD", label: "Hold", color: "bg-red-50" },
] as const;

type BugStatus =
  | "YET_TO_START"
  | "IN_PROGRESS"
  | "DEPLOYED_TO_DEV"
  | "DEPLOYED_TO_TEST"
  | "DEPLOYED_TO_STAGE"
  | "DEPLOYED_TO_PROD"
  | "HOLD"
  | "COMPLETED";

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

interface KanbanBoardProps {
  sprintBoardId: string;
  initialBugs: Bug[];
  members: Member[];
  orgRole: string;
  currentUserId: string;
}

export function KanbanBoard({
  sprintBoardId,
  initialBugs,
  members,
  orgRole,
  currentUserId,
}: KanbanBoardProps) {
  const [bugs, setBugs] = useState<Bug[]>(initialBugs);
  const [filterAssignee, setFilterAssignee] = useState("");
  const [filterRepo, setFilterRepo] = useState("");
  const [selectedBug, setSelectedBug] = useState<Bug | null>(null);

  const canManage = orgRole === "MANAGER" || orgRole === "TL";

  // Socket real-time
  useEffect(() => {
    const socket = getSocket();
    socket.connect();

    socket.on(
      "bug:status_changed",
      ({ id, status }: { id: string; status: BugStatus }) => {
        setBugs((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status } : b))
        );
      }
    );

    socket.on("bug:updated", (updated: Bug) => {
      setBugs((prev) =>
        prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b))
      );
    });

    return () => {
      socket.off("bug:status_changed");
      socket.off("bug:updated");
    };
  }, []);

  async function handleDragEnd(result: DropResult) {
    if (!result.destination) return;
    const bugId = result.draggableId;
    const newStatus = result.destination.droppableId as BugStatus;

    const bug = bugs.find((b) => b.id === bugId);
    if (!bug || bug.status === newStatus) return;

    // Optimistic update
    setBugs((prev) =>
      prev.map((b) => (b.id === bugId ? { ...b, status: newStatus } : b))
    );

    try {
      const res = await fetch(`/api/bugs/${bugId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed");

      // Emit socket event
      const socket = getSocket();
      socket.emit("bug:status_changed", { id: bugId, status: newStatus });
    } catch {
      toast.error("Failed to update bug status");
      // Revert
      setBugs((prev) =>
        prev.map((b) => (b.id === bugId ? { ...b, status: bug.status } : b))
      );
    }
  }

  // Collect all unique repos for filter
  const allRepos = Array.from(
    new Set(bugs.flatMap((b) => b.repositories))
  ).sort();

  const filteredBugs = bugs.filter((b) => {
    if (filterAssignee && b.assignedUserId !== filterAssignee) return false;
    if (filterRepo && !b.repositories.includes(filterRepo)) return false;
    return true;
  });

  function getBugsForColumn(status: string) {
    return filteredBugs.filter((b) => b.status === status);
  }

  function handleBugUpdated(updated: Bug) {
    setBugs((prev) =>
      prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b))
    );
    setSelectedBug(updated);
  }

  function handleBugDeleted(id: string) {
    setBugs((prev) => prev.filter((b) => b.id !== id));
    setSelectedBug(null);
  }

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex items-center gap-3">
        <select
          value={filterAssignee}
          onChange={(e) => setFilterAssignee(e.target.value)}
          className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed w-44 h-8 text-xs"
        >
          <option value="">All assignees</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {allRepos.length > 0 && (
          <select
            value={filterRepo}
            onChange={(e) => setFilterRepo(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed w-40 h-8 text-xs"
          >
            <option value="">All repos</option>
            {allRepos.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        )}

        <span className="text-xs text-gray-500 ml-auto">
          {filteredBugs.length} bug{filteredBugs.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Kanban columns */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map((col) => {
            const colBugs = getBugsForColumn(col.id);
            return (
              <div
                key={col.id}
                className="flex-shrink-0 w-56 flex flex-col"
              >
                <div
                  className={`rounded-t-lg px-3 py-2 ${col.color} border border-b-0 border-gray-200`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700">
                      {col.label}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-xs h-5 min-w-5 flex items-center justify-center"
                    >
                      {colBugs.length}
                    </Badge>
                  </div>
                </div>

                <Droppable droppableId={col.id} isDropDisabled={!canManage}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex-1 min-h-[400px] rounded-b-lg border border-gray-200 p-2 space-y-2 transition-colors ${
                        snapshot.isDraggingOver ? "bg-indigo-50" : "bg-gray-50"
                      }`}
                    >
                      {colBugs.map((bug, index) => (
                        <Draggable
                          key={bug.id}
                          draggableId={bug.id}
                          index={index}
                          isDragDisabled={!canManage}
                        >
                          {(dragProvided, dragSnapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              {...dragProvided.dragHandleProps}
                              onClick={() => setSelectedBug(bug)}
                              className={`rounded-lg border bg-white p-3 shadow-sm cursor-pointer hover:shadow-md transition-shadow ${
                                dragSnapshot.isDragging
                                  ? "shadow-lg ring-2 ring-indigo-300"
                                  : ""
                              }`}
                            >
                              <div className="space-y-2">
                                <p className="text-xs font-mono font-bold text-gray-700">
                                  {bug.bugId}
                                </p>
                                {bug.branchName && (
                                  <p className="text-xs text-gray-500 truncate">
                                    {bug.branchName}
                                  </p>
                                )}
                                {bug.repositories.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {bug.repositories.slice(0, 2).map((r) => (
                                      <Badge
                                        key={r}
                                        variant="outline"
                                        className="text-xs px-1.5 py-0"
                                      >
                                        {r}
                                      </Badge>
                                    ))}
                                    {bug.repositories.length > 2 && (
                                      <Badge
                                        variant="outline"
                                        className="text-xs px-1.5 py-0"
                                      >
                                        +{bug.repositories.length - 2}
                                      </Badge>
                                    )}
                                  </div>
                                )}
                                {bug.assignedUser && (
                                  <div className="flex items-center gap-1.5 pt-1">
                                    <Avatar className="h-5 w-5">
                                      <AvatarImage
                                        src={bug.assignedUser.avatarUrl ?? undefined}
                                        alt={bug.assignedUser.name ?? ""}
                                      />
                                      <AvatarFallback className="text-xs">
                                        {(
                                          bug.assignedUser.name ??
                                          bug.assignedUser.email
                                        )
                                          .charAt(0)
                                          .toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <span className="text-xs text-gray-500 truncate">
                                      {bug.assignedUser.name ??
                                        bug.assignedUser.email}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>

      {selectedBug && (
        <BugDetailModal
          bug={selectedBug}
          members={members}
          onClose={() => setSelectedBug(null)}
          onUpdated={handleBugUpdated}
          onDeleted={handleBugDeleted}
          canManage={canManage}
        />
      )}
    </div>
  );
}
