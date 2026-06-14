"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/lib/permissions-shared";

type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

interface PermissionOverride {
  id: string;
  permission: string;
  granted: boolean;
  expiresAt: string | null;
  grantedBy: { id: string; name: string | null; email: string };
}

interface PermissionsData {
  role: string;
  roleDefaults: string[];
  overrides: PermissionOverride[];
}

interface Props {
  orgId: string;
  userId: string;
  userName: string;
  memberRole: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PERMISSION_LABELS: Record<string, string> = {
  view_all_messages: "View All Messages",
  view_all_tasks: "View All Tasks",
  view_all_bugs: "View All Bugs",
  view_reports: "View Reports",
  export_data: "Export Data",
  manage_members: "Manage Members",
  create_groups: "Create Groups",
  manage_sprints: "Manage Sprints",
  manage_task_boards: "Manage Task Boards",
};

export function PermissionOverridesDialog({
  orgId,
  userId,
  userName,
  open,
  onOpenChange,
}: Props) {
  const [data, setData] = useState<PermissionsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState<Set<string>>(new Set());

  async function fetchPermissions() {
    setLoading(true);
    try {
      const res = await fetch(`/api/orgs/${orgId}/members/${userId}/permissions`);
      if (!res.ok) throw new Error("Failed to load permissions");
      setData(await res.json());
    } catch {
      toast.error("Failed to load permissions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) fetchPermissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function handleToggle(permission: Permission, currentGranted: boolean) {
    if (saving.has(permission)) return;
    setSaving((s) => new Set(s).add(permission));
    try {
      const res = await fetch(`/api/orgs/${orgId}/members/${userId}/permissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permission, granted: !currentGranted }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to update permission");
      }
      toast.success("Permission updated");
      await fetchPermissions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update permission");
    } finally {
      setSaving((s) => {
        const next = new Set(s);
        next.delete(permission);
        return next;
      });
    }
  }

  async function handleRemoveOverride(permission: Permission) {
    if (saving.has(permission)) return;
    setSaving((s) => new Set(s).add(permission));
    try {
      const res = await fetch(
        `/api/orgs/${orgId}/members/${userId}/permissions?permission=${encodeURIComponent(permission)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Failed to remove override");
      toast.success("Override removed");
      await fetchPermissions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove override");
    } finally {
      setSaving((s) => {
        const next = new Set(s);
        next.delete(permission);
        return next;
      });
    }
  }

  const allPermissions = Object.values(PERMISSIONS);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Permissions — {userName}</DialogTitle>
        </DialogHeader>

        {loading || !data ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {allPermissions.map((permission) => {
              const override = data.overrides.find((o) => o.permission === permission);
              const isFromRole = data.roleDefaults.includes(permission);
              const isLocked = isFromRole && !override;
              const granted = override ? override.granted : isFromRole;
              const isSaving = saving.has(permission);

              return (
                <div
                  key={permission}
                  className="flex items-center justify-between rounded-md border px-3 py-2"
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">
                        {PERMISSION_LABELS[permission] ?? permission}
                      </span>
                      {isLocked && (
                        <Badge variant="secondary" className="text-xs">
                          via role
                        </Badge>
                      )}
                      {override && (
                        <Badge variant="outline" className="text-xs">
                          override
                        </Badge>
                      )}
                    </div>
                    {override?.expiresAt && (
                      <span className="text-xs text-muted-foreground">
                        Expires {new Date(override.expiresAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Switch
                      checked={granted}
                      disabled={isLocked || isSaving}
                      onCheckedChange={() => handleToggle(permission, granted)}
                    />
                    {override && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={isSaving}
                        onClick={() => handleRemoveOverride(permission)}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
