import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getBoardWithAccess(boardId: string, userId: string) {
  const board = await prisma.taskBoard.findUnique({
    where: { id: boardId },
    include: {
      tasks: {
        include: {
          assignedUser: { select: { id: true, name: true, email: true, avatarUrl: true } },
        },
        orderBy: { createdAt: "asc" },
      },
      doubts: { orderBy: { sNo: "asc" } },
      milestones: { orderBy: { date: "asc" } },
      migrations: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!board) return { board: null, orgMember: null };

  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: board.orgId, userId } },
  });

  return { board, orgMember };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const { board, orgMember } = await getBoardWithAccess(boardId, session.user.id);

  if (!board) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!orgMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  return NextResponse.json(board);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const { board, orgMember } = await getBoardWithAccess(boardId, session.user.id);

  if (!board) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!orgMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { featureName } = body;

  const updated = await prisma.taskBoard.update({
    where: { id: boardId },
    data: { ...(featureName !== undefined && { featureName }) },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const { board, orgMember } = await getBoardWithAccess(boardId, session.user.id);

  if (!board) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!orgMember || orgMember.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.taskBoard.delete({ where: { id: boardId } });

  return NextResponse.json({ success: true });
}
