"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

interface DangerZoneProps {
  orgId: string;
  orgName: string;
}

export function DangerZone({ orgId, orgName }: DangerZoneProps) {
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "confirm">("idle");
  const [confirmName, setConfirmName] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (confirmName !== orgName) {
      toast.error("Organization name does not match");
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/orgs/${orgId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to delete");
      }
      toast.success("Organization deleted");
      router.push("/");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
      setDeleting(false);
    }
  }

  return (
    <Card className="border-red-200">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <CardTitle className="text-base text-red-700">Danger Zone</CardTitle>
        </div>
        <CardDescription>
          These actions are irreversible. Please proceed with caution.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {step === "idle" ? (
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4">
            <div>
              <p className="font-medium text-red-800 text-sm">Delete Organization</p>
              <p className="text-xs text-red-600 mt-0.5">
                Permanently delete this organization and all of its data.
              </p>
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setStep("confirm")}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Delete
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-4">
            <div>
              <p className="font-semibold text-red-800 text-sm">
                This will permanently delete the organization.
              </p>
              <p className="text-xs text-red-600 mt-1">
                Type <strong>{orgName}</strong> to confirm deletion.
              </p>
            </div>
            <Input
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={orgName}
              className="border-red-300 focus-visible:ring-red-400"
            />
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setStep("idle");
                  setConfirmName("");
                }}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={confirmName !== orgName || deleting}
              >
                {deleting ? "Deleting…" : "Permanently Delete"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
