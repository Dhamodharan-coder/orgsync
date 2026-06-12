import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function verifyBoardAccess(boardId: string, userId: string) {
  const board = await prisma.sprintBoard.findUnique({ where: { id: boardId } });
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

  const bugs = await prisma.bugTask.findMany({
    where: { sprintBoardId: boardId },
    include: {
      assignedUser: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(bugs);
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
    bugId,
    branchName,
    status,
    repositories,
    migrationCommands,
    testCases,
    purgeBranch,
    assignedUserId,
  } = body;

  if (!bugId) return NextResponse.json({ error: "bugId is required" }, { status: 400 });

  const bug = await prisma.bugTask.create({
    data: {
      sprintBoardId: boardId,
      bugId,
      branchName,
      status: status ?? "YET_TO_START",
      repositories: repositories ?? [],
      migrationCommands,
      testCases,
      purgeBranch: purgeBranch ?? false,
      assignedUserId: assignedUserId ?? null,
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  });

  return NextResponse.json(bug, { status: 201 });
}
