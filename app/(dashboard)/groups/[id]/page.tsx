import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ReposTab } from "@/components/groups/ReposTab";
import { MessagesTab } from "@/components/groups/MessagesTab";
import { BugTrackerTab } from "@/components/groups/BugTrackerTab";
import { TaskBreakdownTab } from "@/components/groups/TaskBreakdownTab";
import { Users } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function GroupDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const group = await prisma.group.findUnique({
    where: { id },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      },
    },
  });

  if (!group) notFound();

  // Get current user's org membership for role check
  const orgMember = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id, orgId: group.orgId },
  });

  if (!orgMember) redirect("/dashboard");

  // Get active sprint board and task board for this group
  const [sprintBoard, taskBoard] = await Promise.all([
    prisma.sprintBoard.findFirst({
      where: { groupId: id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.taskBoard.findFirst({
      where: { groupId: id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const groupMembers = group.members.map((m) => ({
    id: m.userId,
    name: m.user.name ?? m.user.email,
    email: m.user.email,
    avatarUrl: m.user.avatarUrl ?? undefined,
    role: m.role,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-indigo-100 p-2.5">
          <Users className="h-5 w-5 text-indigo-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{group.name}</h1>
          {group.description && (
            <p className="mt-1 text-sm text-gray-500">{group.description}</p>
          )}
          <p className="mt-1 text-xs text-gray-400">
            {group.members.length} member{group.members.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      <Tabs defaultValue="repos">
        <TabsList>
          <TabsTrigger value="repos">Repos</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
          <TabsTrigger value="bugs">Bug Tracker</TabsTrigger>
          <TabsTrigger value="tasks">Task Breakdown</TabsTrigger>
        </TabsList>

        <TabsContent value="repos">
          <ReposTab groupId={id} orgRole={orgMember.role} />
        </TabsContent>

        <TabsContent value="messages">
          <MessagesTab
            groupId={id}
            groupMembers={groupMembers}
            currentUserId={session.user.id}
            orgRole={orgMember.role}
          />
        </TabsContent>

        <TabsContent value="bugs">
          <BugTrackerTab
            groupId={id}
            sprintBoardId={sprintBoard?.id ?? null}
            groupMembers={groupMembers}
            currentUserId={session.user.id}
            orgRole={orgMember.role}
          />
        </TabsContent>

        <TabsContent value="tasks">
          <TaskBreakdownTab
            groupId={id}
            taskBoardId={taskBoard?.id ?? null}
            groupMembers={groupMembers}
            currentUserId={session.user.id}
            orgRole={orgMember.role}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
