import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Kanban, CalendarDays, Plus } from "lucide-react";
import { CreateSprintDialog } from "@/components/board/CreateSprintDialog";

export default async function SprintBoardPage() {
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

  const boards = await prisma.sprintBoard.findMany({
    where: { orgId: orgMember.orgId },
    include: {
      bugs: {
        select: { id: true, status: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  function getStats(bugs: { status: string }[]) {
    const total = bugs.length;
    const done = bugs.filter((b) => b.status === "COMPLETED" || b.status === "DEPLOYED_TO_PROD").length;
    const open = total - done;
    return { total, done, open };
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sprint Board</h1>
          <p className="mt-1 text-sm text-gray-500">
            {boards.length} sprint{boards.length !== 1 ? "s" : ""}
          </p>
        </div>
        <CreateSprintDialog orgId={orgMember.orgId} />
      </div>

      {boards.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-center gap-4">
          <div className="rounded-full bg-gray-100 p-4">
            <Kanban className="h-8 w-8 text-gray-400" />
          </div>
          <div>
            <p className="font-medium text-gray-700">No sprints yet</p>
            <p className="text-sm text-gray-500 mt-1">
              Create a sprint to start tracking bugs.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {boards.map((board) => {
            const stats = getStats(board.bugs);
            return (
              <Link key={board.id} href={`/sprint-board/${board.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{board.sprintName}</CardTitle>
                      <Badge variant="outline" className="text-xs shrink-0">
                        Sprint {board.sprintNumber}
                      </Badge>
                    </div>
                    {(board.startDate || board.endDate) && (
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {board.startDate
                          ? new Date(board.startDate).toLocaleDateString()
                          : "?"}
                        {" → "}
                        {board.endDate
                          ? new Date(board.endDate).toLocaleDateString()
                          : "?"}
                      </div>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                        <p className="text-xs text-gray-500">Total</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-blue-600">{stats.open}</p>
                        <p className="text-xs text-gray-500">Open</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-green-600">{stats.done}</p>
                        <p className="text-xs text-gray-500">Done</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
