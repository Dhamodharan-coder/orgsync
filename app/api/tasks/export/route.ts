import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { exportTaskBreakdownExcel } from "@/lib/excel/export-tasks";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const taskBoardId = searchParams.get("taskBoardId");

  if (!taskBoardId) {
    return NextResponse.json({ error: "taskBoardId is required" }, { status: 400 });
  }

  const board = await prisma.taskBoard.findUnique({ where: { id: taskBoardId } });
  if (!board) return NextResponse.json({ error: "Task board not found" }, { status: 404 });

  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: board.orgId, userId: session.user.id } },
  });
  if (!orgMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [tasks, doubts, milestones, migrations] = await Promise.all([
    prisma.task.findMany({
      where: { taskBoardId },
      include: { assignedUser: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.taskDoubt.findMany({
      where: { taskBoardId },
      orderBy: { sNo: "asc" },
    }),
    prisma.taskMilestone.findMany({
      where: { taskBoardId },
      orderBy: { date: "asc" },
    }),
    prisma.taskMigration.findMany({
      where: { taskBoardId },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const buffer = exportTaskBreakdownExcel({ tasks, doubts, milestones, migrations });

  const safeName = board.featureName.replace(/[^a-zA-Z0-9-_]/g, "-").slice(0, 50);

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${safeName}-tasks.xlsx"`,
    },
  });
}
