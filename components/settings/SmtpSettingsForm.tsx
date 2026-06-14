"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

interface SmtpConfig {
  smtpHost?: string | null;
  smtpPort?: number | null;
  smtpUser?: string | null;
  smtpFrom?: string | null;
  smtpConfigured?: boolean;
}

interface SmtpSettingsFormProps {
  orgId: string;
  initialConfig: SmtpConfig;
}

export function SmtpSettingsForm({ orgId, initialConfig }: SmtpSettingsFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    smtpHost: initialConfig.smtpHost ?? "",
    smtpPort: initialConfig.smtpPort?.toString() ?? "587",
    smtpUser: initialConfig.smtpUser ?? "",
    smtpPass: "",
    smtpFrom: initialConfig.smtpFrom ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  function update(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, string | number | undefined> = {
        smtpHost: form.smtpHost || undefined,
        smtpPort: form.smtpPort ? Number(form.smtpPort) : undefined,
        smtpUser: form.smtpUser || undefined,
        smtpFrom: form.smtpFrom || undefined,
      };
      if (form.smtpPass) payload.smtpPass = form.smtpPass;

      const res = await fetch(`/api/orgs/${orgId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to save");
      }
      toast.success("SMTP settings saved");
      setForm((f) => ({ ...f, smtpPass: "" }));
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    try {
      const res = await fetch(`/api/orgs/${orgId}/smtp/test`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Test failed");
      toast.success("Test email sent successfully");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test failed");
    } finally {
      setTesting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">SMTP Configuration</CardTitle>
        <CardDescription>Configure outbound email for invitations and notifications.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2 sm:col-span-1">
              <Label htmlFor="smtp-host">SMTP Host</Label>
              <Input
                id="smtp-host"
                placeholder="smtp.example.com"
                value={form.smtpHost}
                onChange={update("smtpHost")}
              />
            </div>
            <div className="space-y-1.5 col-span-2 sm:col-span-1">
              <Label htmlFor="smtp-port">Port</Label>
              <Input
                id="smtp-port"
                type="number"
                placeholder="587"
                value={form.smtpPort}
                onChange={update("smtpPort")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="smtp-user">Username</Label>
            <Input
              id="smtp-user"
              placeholder="user@example.com"
              value={form.smtpUser}
              onChange={update("smtpUser")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="smtp-pass">Password</Label>
            <Input
              id="smtp-pass"
              type="password"
              placeholder={initialConfig.smtpConfigured ? "••••••••" : "Enter password"}
              value={form.smtpPass}
              onChange={update("smtpPass")}
            />
            {initialConfig.smtpConfigured && (
              <p className="text-xs text-gray-400">Leave blank to keep existing password.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="smtp-from">From Address</Label>
            <Input
              id="smtp-from"
              placeholder="noreply@example.com"
              value={form.smtpFrom}
              onChange={update("smtpFrom")}
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save Settings"}
            </Button>
            {initialConfig.smtpConfigured && (
              <Button type="button" variant="outline" onClick={handleTest} disabled={testing}>
                {testing ? "Sending…" : "Send Test Email"}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
