import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getBoardWithAccess(boardId: string, userId: string) {
  const board = await prisma.sprintBoard.findUnique({
    where: { id: boardId },
    include: {
      bugs: {
        include: {
          assignedUser: { select: { id: true, name: true, email: true, avatarUrl: true } },
        },
      },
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
  const { sprintName, sprintNumber, startDate, endDate, groupId } = body;

  const updated = await prisma.sprintBoard.update({
    where: { id: boardId },
    data: {
      ...(sprintName !== undefined && { sprintName }),
      ...(sprintNumber !== undefined && { sprintNumber }),
      ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
      ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      ...(groupId !== undefined && { groupId }),
    },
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

  await prisma.sprintBoard.delete({ where: { id: boardId } });

  return NextResponse.json({ success: true });
}
