"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface Invite {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
  createdAt: string;
  invitedBy: { name: string | null; email: string };
}

interface PendingInvitesListProps {
  orgId: string;
  invites: Invite[];
}

export function PendingInvitesList({ orgId, invites: initialInvites }: PendingInvitesListProps) {
  const router = useRouter();
  const [invites, setInvites] = useState(initialInvites);
  const [revoking, setRevoking] = useState<string | null>(null);

  async function handleRevoke(id: string) {
    setRevoking(id);
    try {
      const res = await fetch(`/api/orgs/${orgId}/invites/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to revoke invite");
      }
      setInvites((prev) => prev.filter((i) => i.id !== id));
      toast.success("Invite revoked");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke");
    } finally {
      setRevoking(null);
    }
  }

  if (invites.length === 0) {
    return <p className="text-sm text-gray-500">No pending invitations.</p>;
  }

  const roleColors: Record<string, string> = {
    OWNER: "bg-yellow-100 text-yellow-700",
    MANAGER: "bg-indigo-100 text-indigo-700",
    TL: "bg-purple-100 text-purple-700",
    MEMBER: "bg-gray-100 text-gray-700",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Invited by</TableHead>
            <TableHead>Expires</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invites.map((invite) => (
            <TableRow key={invite.id}>
              <TableCell className="font-medium text-gray-900">{invite.email}</TableCell>
              <TableCell>
                <Badge className={roleColors[invite.role] ?? "bg-gray-100 text-gray-700"}>
                  {invite.role}
                </Badge>
              </TableCell>
              <TableCell className="text-gray-500 text-sm">
                {invite.invitedBy.name ?? invite.invitedBy.email}
              </TableCell>
              <TableCell className="text-gray-500 text-sm">
                {new Date(invite.expiresAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRevoke(invite.id)}
                  disabled={revoking === invite.id}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  {revoking === invite.id ? "Revoking…" : "Revoke"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
