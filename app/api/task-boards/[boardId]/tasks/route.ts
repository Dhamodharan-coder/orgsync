import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function verifyBoardAccess(boardId: string, userId: string) {
  const board = await prisma.taskBoard.findUnique({ where: { id: boardId } });
  if (!board) return null;
  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: board.orgId, userId } },
  });
  return orgMember ? board : null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const board = await verifyBoardAccess(boardId, session.user.id);
  if (!board) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const tasks = await prisma.task.findMany({
    where: { taskBoardId: boardId },
    include: {
      assignedUser: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(tasks);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const board = await verifyBoardAccess(boardId, session.user.id);
  if (!board) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const {
    feature,
    phase,
    taskId,
    subTask,
    acceptanceCriteria,
    eta,
    comments,
    status,
    assignedUserId,
    etd,
    atd,
  } = body;

  const task = await prisma.task.create({
    data: {
      taskBoardId: boardId,
      feature,
      phase,
      taskId,
      subTask,
      acceptanceCriteria,
      eta: eta ? new Date(eta) : null,
      comments,
      status: status ?? "NOT_STARTED",
      assignedUserId: assignedUserId ?? null,
      etd: etd ? new Date(etd) : null,
      atd: atd ? new Date(atd) : null,
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  });

  return NextResponse.json(task, { status: 201 });
}
