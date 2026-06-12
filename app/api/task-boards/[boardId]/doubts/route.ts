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

  const doubts = await prisma.taskDoubt.findMany({
    where: { taskBoardId: boardId },
    orderBy: { sNo: "asc" },
  });

  return NextResponse.json(doubts);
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
  const { sNo, doubt, answer } = body;

  if (!doubt) return NextResponse.json({ error: "doubt is required" }, { status: 400 });

  const created = await prisma.taskDoubt.create({
    data: {
      taskBoardId: boardId,
      sNo: sNo ?? 0,
      doubt,
      answer: answer ?? null,
    },
  });

  return NextResponse.json(created, { status: 201 });
}
