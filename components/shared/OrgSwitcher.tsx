"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, ChevronDown, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Org {
  id: string;
  name: string;
}

interface OrgSwitcherProps {
  currentOrgId: string;
  currentOrgName: string;
  orgs: Org[];
}

export function OrgSwitcher({
  currentOrgId,
  currentOrgName,
  orgs,
}: OrgSwitcherProps) {
  const router = useRouter();
  const [isSwitching, setIsSwitching] = useState(false);

  async function handleSwitch(orgId: string) {
    if (orgId === currentOrgId || isSwitching) return;

    setIsSwitching(true);
    try {
      await fetch("/api/orgs/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orgId }),
      });
      router.refresh();
    } catch (err) {
      console.error("[OrgSwitcher] Failed to switch org:", err);
    } finally {
      setIsSwitching(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={isSwitching}
        render={
          <button className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:bg-gray-100 px-3 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed" />
        }
      >
        <Building2 className="h-4 w-4 text-gray-400" />
        <span className="max-w-[160px] truncate">{currentOrgName}</span>
        <ChevronDown className="h-4 w-4 text-gray-400" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-56">
        <div className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Your Organizations
        </div>
        <DropdownMenuSeparator />
        {orgs.map((org) => (
          <DropdownMenuItem
            key={org.id}
            onClick={() => handleSwitch(org.id)}
            className="flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Building2 className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <span className="truncate">{org.name}</span>
            </div>
            {org.id === currentOrgId && (
              <Check className="h-4 w-4 text-indigo-600 flex-shrink-0" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
