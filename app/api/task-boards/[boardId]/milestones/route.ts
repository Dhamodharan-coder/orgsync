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

  const milestones = await prisma.taskMilestone.findMany({
    where: { taskBoardId: boardId },
    orderBy: { date: "asc" },
  });

  return NextResponse.json(milestones);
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
  const { date, milestone, status, comments } = body;

  if (!milestone) return NextResponse.json({ error: "milestone is required" }, { status: 400 });

  const created = await prisma.taskMilestone.create({
    data: {
      taskBoardId: boardId,
      date: date ? new Date(date) : null,
      milestone,
      status: status ?? null,
      comments: comments ?? null,
    },
  });

  return NextResponse.json(created, { status: 201 });
}
