"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function JoinViaInviteForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function extractToken(raw: string): string {
    const trimmed = raw.trim();
    try {
      const url = new URL(trimmed);
      const parts = url.pathname.split("/").filter(Boolean);
      const idx = parts.indexOf("invite");
      if (idx !== -1 && parts[idx + 1]) return parts[idx + 1];
    } catch {
      // not a URL, use directly
    }
    return trimmed;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = extractToken(value);
    if (!token) {
      setError("Please enter a valid invite token or link.");
      return;
    }
    router.push(`/invite/${token}`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="invite-token">Invite token or link</Label>
        <Input
          id="invite-token"
          placeholder="Paste your invite link or token here"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
      <Button type="submit" className="w-full">
        Join Organization
      </Button>
    </form>
  );
}
