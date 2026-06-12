"use client";

import { useState } from "react";
import { toast } from "sonner";

interface RoleSelectProps {
  orgId: string;
  userId: string;
  currentRole: string;
}

export function RoleSelect({ orgId, userId, currentRole }: RoleSelectProps) {
  const [role, setRole] = useState(currentRole);
  const [saving, setSaving] = useState(false);

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newRole = e.target.value as "MANAGER" | "TL" | "MEMBER";
    setSaving(true);
    try {
      const res = await fetch(`/api/orgs/${orgId}/members/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update role");
      }

      setRole(newRole);
      toast.success("Role updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setSaving(false);
    }
  }

  return (
    <select
      value={role}
      onChange={handleChange}
      disabled={saving}
      className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed w-32 h-8 text-xs"
    >
      <option value="MANAGER">Manager</option>
      <option value="TL">Team Lead</option>
      <option value="MEMBER">Member</option>
    </select>
  );
}
