"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Copy, Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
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
import { AddRepoDialog } from "@/components/groups/AddRepoDialog";

interface Repo {
  id: string;
  name: string;
  url: string;
  branches: string[];
  backendCommands: string[];
  notes: string | null;
}

interface ReposTabProps {
  groupId: string;
  orgRole: string;
}

export function ReposTab({ groupId, orgRole }: ReposTabProps) {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  const canManage = orgRole === "MANAGER" || orgRole === "TL";

  const fetchRepos = useCallback(async () => {
    try {
      const res = await fetch(`/api/groups/${groupId}/repos`);
      if (res.ok) {
        const data = await res.json();
        setRepos(data.repos ?? []);
      }
    } catch {
      toast.error("Failed to load repos");
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchRepos();
  }, [fetchRepos]);

  async function handleDelete(repoId: string) {
    if (!confirm("Delete this repository?")) return;
    try {
      const res = await fetch(`/api/groups/${groupId}/repos/${repoId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed");
      toast.success("Repo deleted");
      setRepos((prev) => prev.filter((r) => r.id !== repoId));
    } catch {
      toast.error("Failed to delete repo");
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      toast.success("Copied to clipboard");
    });
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {repos.length} repo{repos.length !== 1 ? "s" : ""}
        </p>
        {canManage && (
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Add Repo
          </Button>
        )}
      </div>

      {repos.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          No repositories yet.
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Branches</TableHead>
                <TableHead>Backend Commands</TableHead>
                <TableHead>Notes</TableHead>
                {canManage && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {repos.map((repo) => (
                <TableRow key={repo.id}>
                  <TableCell className="font-medium text-gray-900">
                    {repo.name}
                  </TableCell>
                  <TableCell>
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:underline text-sm"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {repo.url.replace(/^https?:\/\//, "").substring(0, 30)}
                      {repo.url.length > 30 ? "…" : ""}
                    </a>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {repo.branches.map((b) => (
                        <Badge key={b} variant="outline" className="text-xs">
                          {b}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {repo.backendCommands.map((cmd, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <code className="text-xs bg-gray-100 px-2 py-0.5 rounded font-mono max-w-[200px] truncate">
                            {cmd}
                          </code>
                          <button
                            onClick={() => copyToClipboard(cmd)}
                            className="text-gray-400 hover:text-gray-700 transition-colors"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-gray-500 text-sm max-w-[150px] truncate">
                    {repo.notes ?? "—"}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="destructive"
                          size="icon-sm"
                          onClick={() => handleDelete(repo.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AddRepoDialog
        groupId={groupId}
        open={addOpen}
        onOpenChange={setAddOpen}
        onRepoAdded={(repo) => setRepos((prev) => [...prev, repo])}
      />
    </div>
  );
}
