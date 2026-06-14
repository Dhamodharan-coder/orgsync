"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Shield, ShieldOff, Building2, Ban } from "lucide-react";

type Props = {
  userId: string;
  canCreateOrg: boolean;
  isSuperAdmin: boolean;
  isSelf: boolean;
};

export function UserPermissionToggles({ userId, canCreateOrg, isSuperAdmin, isSelf }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function patch(payload: Record<string, boolean>, key: string) {
    setLoading(key);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error ?? "Update failed");
        return;
      }
      toast.success("User updated");
      router.refresh();
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex items-center gap-2 justify-end flex-wrap">
      <Button
        variant="outline"
        size="sm"
        disabled={loading !== null}
        onClick={() => patch({ canCreateOrg: !canCreateOrg }, "canCreateOrg")}
        className={canCreateOrg ? "text-orange-600 border-orange-200 hover:bg-orange-50" : "text-gray-600"}
      >
        {canCreateOrg ? (
          <><Ban className="h-3.5 w-3.5 mr-1" />Revoke Org</>
        ) : (
          <><Building2 className="h-3.5 w-3.5 mr-1" />Grant Org</>
        )}
      </Button>

      <Button
        variant="outline"
        size="sm"
        disabled={loading !== null || (isSelf && isSuperAdmin)}
        onClick={() => patch({ isSuperAdmin: !isSuperAdmin }, "isSuperAdmin")}
        className={isSuperAdmin ? "text-purple-600 border-purple-200 hover:bg-purple-50" : "text-gray-600"}
        title={isSelf && isSuperAdmin ? "Cannot revoke your own superAdmin status" : undefined}
      >
        {isSuperAdmin ? (
          <><ShieldOff className="h-3.5 w-3.5 mr-1" />Revoke Admin</>
        ) : (
          <><Shield className="h-3.5 w-3.5 mr-1" />Make Admin</>
        )}
      </Button>
    </div>
  );
}
