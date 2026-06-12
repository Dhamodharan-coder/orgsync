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

interface Repo {
  id: string;
  name: string;
  url: string;
  branches: string[];
  backendCommands: string[];
  notes: string | null;
}

interface AddRepoDialogProps {
  groupId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRepoAdded: (repo: Repo) => void;
}

export function AddRepoDialog({
  groupId,
  open,
  onOpenChange,
  onRepoAdded,
}: AddRepoDialogProps) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    url: "",
    branches: "",
    backendCommands: "",
    notes: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        url: form.url.trim(),
        branches: form.branches
          .split(",")
          .map((b) => b.trim())
          .filter(Boolean),
        backendCommands: form.backendCommands
          .split("\n")
          .map((c) => c.trim())
          .filter(Boolean),
        notes: form.notes.trim() || undefined,
      };

      const res = await fetch(`/api/groups/${groupId}/repos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to add repo");
      }

      const data = await res.json();
      toast.success("Repository added");
      onRepoAdded(data.repo);
      onOpenChange(false);
      setForm({ name: "", url: "", branches: "", backendCommands: "", notes: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add repo");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Repository</DialogTitle>
          <DialogDescription>
            Link a repository to this group.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="repo-name">Name</Label>
            <Input
              id="repo-name"
              placeholder="e.g. api-service"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="repo-url">URL</Label>
            <Input
              id="repo-url"
              type="url"
              placeholder="https://github.com/org/repo"
              value={form.url}
              onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="repo-branches">
              Branches{" "}
              <span className="text-gray-400 font-normal">(comma-separated)</span>
            </Label>
            <Input
              id="repo-branches"
              placeholder="main, develop, feature/auth"
              value={form.branches}
              onChange={(e) => setForm((f) => ({ ...f, branches: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="repo-commands">
              Backend Commands{" "}
              <span className="text-gray-400 font-normal">(one per line)</span>
            </Label>
            <Textarea
              id="repo-commands"
              placeholder={"npm run start\nnpm run migrate"}
              value={form.backendCommands}
              onChange={(e) =>
                setForm((f) => ({ ...f, backendCommands: e.target.value }))
              }
              rows={3}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="repo-notes">Notes</Label>
            <Textarea
              id="repo-notes"
              placeholder="Optional notes…"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              rows={2}
            />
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
              {loading ? "Adding…" : "Add Repository"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
