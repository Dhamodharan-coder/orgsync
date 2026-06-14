import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OrgSettingsForm } from "@/components/settings/OrgSettingsForm";
import { DangerZone } from "@/components/settings/DangerZone";
import { SmtpSettingsForm } from "@/components/settings/SmtpSettingsForm";
import { MicrosoftSyncButton } from "@/components/settings/MicrosoftSyncButton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const orgMember = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id },
    include: { org: true },
    orderBy: { joinedAt: "asc" },
  });

  if (!orgMember) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        You are not part of any organization.
      </div>
    );
  }

  const { org, role } = orgMember;
  const isManager = role === "MANAGER" || role === "OWNER";

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your organization settings.</p>
      </div>

      <Tabs defaultValue="org">
        <TabsList>
          <TabsTrigger value="org">Organization</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          {isManager && <TabsTrigger value="smtp">SMTP</TabsTrigger>}
          {isManager && <TabsTrigger value="danger">Danger Zone</TabsTrigger>}
        </TabsList>

        <TabsContent value="org">
          <div className="space-y-4">
            <OrgSettingsForm
              orgId={org.id}
              orgName={org.name}
              logoUrl={org.logoUrl ?? ""}
              canEdit={isManager}
            />
            {org.microsoftTenantId && isManager && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Azure AD Sync</CardTitle>
                  <CardDescription>
                    Synchronize users and groups from Microsoft Entra ID.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <MicrosoftSyncButton />
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="integrations">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Microsoft Azure AD</CardTitle>
                <CardDescription>
                  Connect Microsoft Entra ID for SSO login.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tenant-id">Tenant ID</Label>
                  <Input
                    id="tenant-id"
                    type="text"
                    readOnly
                    value={
                      org.microsoftTenantId
                        ? `${org.microsoftTenantId.substring(0, 8)}${"•".repeat(28)}`
                        : ""
                    }
                    placeholder="Not configured"
                    className="font-mono"
                  />
                  <p className="text-xs text-gray-500">
                    Configure via environment variable{" "}
                    <code className="bg-gray-100 px-1 rounded">AZURE_AD_TENANT_ID</code>.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {isManager && (
          <TabsContent value="smtp">
            <SmtpSettingsForm
              orgId={org.id}
              initialConfig={{
                smtpHost: org.smtpHost,
                smtpPort: org.smtpPort,
                smtpUser: org.smtpUser,
                smtpFrom: org.smtpFrom,
                smtpConfigured: !!(org.smtpHost && org.smtpUser && org.smtpPass),
              }}
            />
          </TabsContent>
        )}

        {isManager && (
          <TabsContent value="danger">
            <DangerZone orgId={org.id} orgName={org.name} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
