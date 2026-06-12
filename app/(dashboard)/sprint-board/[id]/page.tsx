import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { KanbanBoard } from "@/components/board/KanbanBoard";
import { Badge } from "@/components/ui/badge";
import { CalendarDays } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SprintBoardDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const board = await prisma.sprintBoard.findUnique({
    where: { id },
    include: {
      bugs: {
        include: {
          assignedUser: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!board) notFound();

  // Verify user has access to this org
  const orgMember = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id, orgId: board.orgId },
  });

  if (!orgMember) redirect("/dashboard");

  // Get org members for filters
  const orgMembers = await prisma.organizationMember.findMany({
    where: { orgId: board.orgId },
    include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
  });

  const bugs = board.bugs.map((b) => ({
    id: b.id,
    bugId: b.bugId,
    branchName: b.branchName,
    status: b.status,
    repositories: b.repositories as string[],
    migrationCommands: b.migrationCommands,
    testCases: b.testCases,
    purgeBranch: b.purgeBranch,
    assignedUserId: b.assignedUserId,
    assignedUser: b.assignedUser,
  }));

  const members = orgMembers.map((m) => ({
    id: m.user.id,
    name: m.user.name ?? m.user.email,
    email: m.user.email,
    avatarUrl: m.user.avatarUrl,
  }));

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold text-gray-900">{board.sprintName}</h1>
          <Badge variant="outline">Sprint {board.sprintNumber}</Badge>
        </div>
        {(board.startDate || board.endDate) && (
          <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1">
            <CalendarDays className="h-4 w-4" />
            {board.startDate
              ? new Date(board.startDate).toLocaleDateString()
              : "?"}{" "}
            →{" "}
            {board.endDate
              ? new Date(board.endDate).toLocaleDateString()
              : "?"}
          </div>
        )}
      </div>

      <KanbanBoard
        sprintBoardId={id}
        initialBugs={bugs}
        members={members}
        orgRole={orgMember.role}
        currentUserId={session.user.id}
      />
    </div>
  );
}
