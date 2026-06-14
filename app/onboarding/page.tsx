import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Building2, Link2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateOrgForm } from "@/components/onboarding/CreateOrgForm";
import { JoinViaInviteForm } from "@/components/onboarding/JoinViaInviteForm";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [user, orgCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { canCreateOrg: true, isSuperAdmin: true },
    }),
    prisma.organization.count(),
  ]);

  // Allow creation if: user has permission, OR no orgs exist yet (bootstrap)
  const canCreate = user?.canCreateOrg || user?.isSuperAdmin || orgCount === 0;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100">
            <Building2 className="h-7 w-7 text-indigo-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Get started with OrgSync</h1>
          <p className="mt-2 text-sm text-gray-500">
            Join an existing organization or create a new one.
          </p>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-indigo-600" />
              <CardTitle className="text-lg">Join via Invite</CardTitle>
            </div>
            <CardDescription>Enter an invite token or paste an invite link.</CardDescription>
          </CardHeader>
          <CardContent>
            <JoinViaInviteForm />
          </CardContent>
        </Card>

        {canCreate ? (
          <Card className="shadow-md">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-indigo-600" />
                <CardTitle className="text-lg">Create Organization</CardTitle>
              </div>
              <CardDescription>You will be the Manager and can invite teammates after.</CardDescription>
            </CardHeader>
            <CardContent>
              <CreateOrgForm />
            </CardContent>
          </Card>
        ) : (
          <p className="text-center text-sm text-gray-500">
            To create an organization, contact your administrator or use an invite link.
          </p>
        )}
      </div>
    </div>
  );
}
