import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Bug, CheckSquare, UserCheck } from "lucide-react";
import { bugStatusLabel, bugStatusColor, taskStatusLabel, taskStatusColor } from "@/lib/utils/status";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const orgMember = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id },
    include: { org: true },
    orderBy: { joinedAt: "asc" },
  });

  const orgId = orgMember?.orgId;

  const [groupCount, openBugsCount, activeTasksCount, memberCount] = await Promise.all([
    orgId ? prisma.group.count({ where: { orgId } }) : 0,
    orgId
      ? prisma.bugTask.count({
          where: {
            sprintBoard: { orgId },
            status: { notIn: ["COMPLETED", "HOLD"] },
          },
        })
      : 0,
    orgId
      ? prisma.task.count({
          where: {
            taskBoard: { orgId },
            status: "IN_PROGRESS",
          },
        })
      : 0,
    orgId ? prisma.organizationMember.count({ where: { orgId } }) : 0,
  ]);

  const [recentBugs, recentTasks] = await Promise.all([
    orgId
      ? prisma.bugTask.findMany({
          where: { sprintBoard: { orgId } },
          orderBy: { updatedAt: "desc" },
          take: 5,
          include: { sprintBoard: { include: { group: { select: { name: true } } } } },
        })
      : [],
    orgId
      ? prisma.task.findMany({
          where: { taskBoard: { orgId } },
          orderBy: { updatedAt: "desc" },
          take: 5,
          include: { taskBoard: { include: { group: { select: { name: true } } } } },
        })
      : [],
  ]);

  const stats = [
    { label: "Total Groups", value: groupCount, icon: Users, color: "text-indigo-600", bg: "bg-indigo-50" },
    { label: "Open Bugs", value: openBugsCount, icon: Bug, color: "text-red-600", bg: "bg-red-50" },
    { label: "Active Tasks", value: activeTasksCount, icon: CheckSquare, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Team Members", value: memberCount, icon: UserCheck, color: "text-green-600", bg: "bg-green-50" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {session.user.name?.split(" ")[0] ?? "there"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Here&apos;s what&apos;s happening in{" "}
          <span className="font-medium text-gray-700">{orgMember?.org.name ?? "your workspace"}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label} className="shadow-sm">
            <CardContent className="flex items-center gap-4 p-6">
              <div className={`rounded-lg p-3 ${bg}`}>
                <Icon className={`h-6 w-6 ${color}`} />
              </div>
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-3xl font-bold text-gray-900">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-gray-800">Recent Bug Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {recentBugs.length === 0 ? (
              <p className="text-sm text-gray-400">No bugs found.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {recentBugs.map((bug) => (
                  <li key={bug.id} className="flex items-start justify-between py-3 gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-800">Bug #{bug.bugId}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {bug.sprintBoard.group?.name ?? bug.sprintBoard.sprintName} &middot;{" "}
                        {new Date(bug.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge className={`shrink-0 text-xs font-medium ${bugStatusColor(bug.status)}`} variant="secondary">
                      {bugStatusLabel(bug.status)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-gray-800">Recent Task Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {recentTasks.length === 0 ? (
              <p className="text-sm text-gray-400">No tasks found.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {recentTasks.map((task) => (
                  <li key={task.id} className="flex items-start justify-between py-3 gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-800">
                        {task.subTask ?? task.feature ?? "Task"}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {task.taskBoard.group?.name ?? task.taskBoard.featureName} &middot;{" "}
                        {new Date(task.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge className={`shrink-0 text-xs font-medium ${taskStatusColor(task.status)}`} variant="secondary">
                      {taskStatusLabel(task.status)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
