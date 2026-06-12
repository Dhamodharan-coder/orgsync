import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, ArrowRight } from "lucide-react";
import { CreateGroupDialog } from "@/components/groups/CreateGroupDialog";

export default async function GroupsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const orgMember = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id },
    orderBy: { joinedAt: "asc" },
  });

  if (!orgMember) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        You are not part of any organization.
      </div>
    );
  }

  const groups = await prisma.group.findMany({
    where: { orgId: orgMember.orgId },
    include: {
      _count: { select: { members: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Fetch org users for CreateGroupDialog
  const orgMembers = await prisma.organizationMember.findMany({
    where: { orgId: orgMember.orgId },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  const orgUsers = orgMembers.map((m) => ({
    id: m.user.id,
    name: m.user.name ?? m.user.email,
    email: m.user.email,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Groups</h1>
          <p className="mt-1 text-sm text-gray-500">
            {groups.length} group{groups.length !== 1 ? "s" : ""}
          </p>
        </div>
        <CreateGroupDialog orgId={orgMember.orgId} orgUsers={orgUsers} />
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-center gap-4">
          <div className="rounded-full bg-gray-100 p-4">
            <Users className="h-8 w-8 text-gray-400" />
          </div>
          <div>
            <p className="font-medium text-gray-700">No groups yet</p>
            <p className="text-sm text-gray-500 mt-1">
              Create a group to collaborate with your team.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <Link key={group.id} href={`/groups/${group.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{group.name}</CardTitle>
                    <ArrowRight className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                  </div>
                  {group.description && (
                    <CardDescription className="line-clamp-2">
                      {group.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-4 w-4" />
                      <span>
                        {group._count.members} member
                        {group._count.members !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {new Date(group.createdAt).toLocaleDateString()}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
