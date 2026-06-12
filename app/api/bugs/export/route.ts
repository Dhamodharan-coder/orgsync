import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { exportSprintBugExcel } from "@/lib/excel/export-bugs";
import { bugStatusLabel } from "@/lib/utils/status";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const sprintBoardId = searchParams.get("sprintBoardId");

  if (!sprintBoardId) {
    return NextResponse.json({ error: "sprintBoardId is required" }, { status: 400 });
  }

  const board = await prisma.sprintBoard.findUnique({ where: { id: sprintBoardId } });
  if (!board) return NextResponse.json({ error: "Sprint board not found" }, { status: 404 });

  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: board.orgId, userId: session.user.id } },
  });
  if (!orgMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const bugs = await prisma.bugTask.findMany({
    where: { sprintBoardId },
    include: {
      assignedUser: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  // Group by assigned user
  const userMap = new Map<string, { userName: string; bugs: typeof bugs }>();

  for (const bug of bugs) {
    const userName = bug.assignedUser?.name ?? "Unassigned";
    const userId = bug.assignedUser?.id ?? "__unassigned__";

    if (!userMap.has(userId)) {
      userMap.set(userId, { userName, bugs: [] });
    }
    userMap.get(userId)!.bugs.push(bug);
  }

  const exportData = Array.from(userMap.values()).map(({ userName, bugs: userBugs }) => ({
    userName,
    bugs: userBugs.map((b) => ({
      bugId: b.bugId,
      branchName: b.branchName ?? "",
      status: bugStatusLabel(b.status),
      repositories: Array.isArray(b.repositories) ? (b.repositories as string[]) : [],
      migrationCommands: b.migrationCommands ?? "",
      testCases: b.testCases ?? "",
      purgeBranch: b.purgeBranch,
    })),
  }));

  const buffer = exportSprintBugExcel(exportData);

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="sprint-${board.sprintNumber}-bugs.xlsx"`,
    },
  });
}
