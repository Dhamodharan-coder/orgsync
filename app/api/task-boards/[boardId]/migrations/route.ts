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

  const migrations = await prisma.taskMigration.findMany({
    where: { taskBoardId: boardId },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(migrations);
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
  const { tableName, description, schema } = body;

  if (!tableName) return NextResponse.json({ error: "tableName is required" }, { status: 400 });

  const created = await prisma.taskMigration.create({
    data: {
      taskBoardId: boardId,
      tableName,
      description: description ?? null,
      schema: schema ?? [],
    },
  });

  return NextResponse.json(created, { status: 201 });
}
