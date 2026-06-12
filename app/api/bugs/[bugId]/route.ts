import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function verifyBugAccess(bugId: string, userId: string) {
  const bug = await prisma.bugTask.findUnique({
    where: { id: bugId },
    include: { sprintBoard: true },
  });
  if (!bug) return null;
  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: bug.sprintBoard.orgId, userId } },
  });
  return orgMember ? bug : null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ bugId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bugId } = await params;
  const bug = await verifyBugAccess(bugId, session.user.id);
  if (!bug) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const {
    bugId: newBugId,
    branchName,
    status,
    repositories,
    migrationCommands,
    testCases,
    purgeBranch,
    assignedUserId,
  } = body;

  const updated = await prisma.bugTask.update({
    where: { id: bugId },
    data: {
      ...(newBugId !== undefined && { bugId: newBugId }),
      ...(branchName !== undefined && { branchName }),
      ...(status !== undefined && { status }),
      ...(repositories !== undefined && { repositories }),
      ...(migrationCommands !== undefined && { migrationCommands }),
      ...(testCases !== undefined && { testCases }),
      ...(purgeBranch !== undefined && { purgeBranch }),
      ...(assignedUserId !== undefined && { assignedUserId }),
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ bugId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bugId } = await params;
  const bug = await verifyBugAccess(bugId, session.user.id);
  if (!bug) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.bugTask.delete({ where: { id: bugId } });

  return NextResponse.json({ success: true });
}
