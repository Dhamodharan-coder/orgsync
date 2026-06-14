"use client";

import { useState } from "react";
import { PermissionOverridesDialog } from "@/components/members/PermissionOverridesDialog";
import { RemoveMemberButton } from "@/components/members/RemoveMemberButton";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MemberActionsCellProps {
  orgId: string;
  userId: string;
  userName: string;
  memberRole: string;
}

export function MemberActionsCell({ orgId, userId, userName, memberRole }: MemberActionsCellProps) {
  const [permOpen, setPermOpen] = useState(false);

  return (
    <div className="flex items-center justify-end gap-2">
      <Button variant="outline" size="sm" onClick={() => setPermOpen(true)}>
        <Settings2 className="h-3.5 w-3.5 mr-1" />
        Permissions
      </Button>
      <PermissionOverridesDialog
        orgId={orgId}
        userId={userId}
        userName={userName}
        memberRole={memberRole}
        open={permOpen}
        onOpenChange={setPermOpen}
      />
      <RemoveMemberButton orgId={orgId} userId={userId} userName={userName} />
    </div>
  );
}
