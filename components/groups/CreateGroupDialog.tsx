"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";

interface OrgUser {
  id: string;
  name: string;
  email: string;
}

interface CreateGroupDialogProps {
  orgId: string;
  orgUsers: OrgUser[];
}

interface MemberSelection {
  userId: string;
  name: string;
  role: "LEAD" | "MEMBER";
}

export function CreateGroupDialog({ orgId, orgUsers }: CreateGroupDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<MemberSelection[]>([]);
  const [selectUserId, setSelectUserId] = useState("");

  function addMember() {
    if (!selectUserId) return;
    if (selectedMembers.some((m) => m.userId === selectUserId)) {
      toast.error("Member already added");
      return;
    }
    const user = orgUsers.find((u) => u.id === selectUserId);
    if (!user) return;
    setSelectedMembers((prev) => [
      ...prev,
      { userId: user.id, name: user.name, role: "MEMBER" },
    ]);
    setSelectUserId("");
  }

  function removeMember(userId: string) {
    setSelectedMembers((prev) => prev.filter((m) => m.userId !== userId));
  }

  function updateRole(userId: string, role: "LEAD" | "MEMBER") {
    setSelectedMembers((prev) =>
      prev.map((m) => (m.userId === userId ? { ...m, role } : m))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Group name is required");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgId,
          name: name.trim(),
          description: description.trim() || undefined,
          members: selectedMembers.map((m) => ({ userId: m.userId, role: m.role })),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create group");
      }

      toast.success("Group created");
      setOpen(false);
      setName("");
      setDescription("");
      setSelectedMembers([]);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create group");
    } finally {
      setLoading(false);
    }
  }

  const availableUsers = orgUsers.filter(
    (u) => !selectedMembers.some((m) => m.userId === u.id)
  );

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 mr-1" />
        New Group
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Create Group</DialogTitle>
            <DialogDescription>
              Set up a new team group for collaboration.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="group-name">Group Name</Label>
              <Input
                id="group-name"
                placeholder="e.g. Backend Team"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="group-desc">Description</Label>
              <Textarea
                id="group-desc"
                placeholder="Optional description…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label>Add Members</Label>
              <div className="flex gap-2">
                <select
                  value={selectUserId}
                  onChange={(e) => setSelectUserId(e.target.value)}
                  className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed flex-1"
                >
                  {availableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
                <Button type="button" variant="outline" onClick={addMember}>
                  Add
                </Button>
              </div>

              {selectedMembers.length > 0 && (
                <div className="space-y-2 mt-2">
                  {selectedMembers.map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-2"
                    >
                      <span className="flex-1 text-sm font-medium text-gray-800">
                        {m.name}
                      </span>
                      <select
                        value={m.role}
                        onChange={(e) =>
                          updateRole(m.userId, e.target.value as "LEAD" | "MEMBER")
                        }
                        className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed w-28 h-7 text-xs"
                      >
                        <option value="LEAD">Lead</option>
                        <option value="MEMBER">Member</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeMember(m.userId)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Creating…" : "Create Group"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
