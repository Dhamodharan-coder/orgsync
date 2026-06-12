import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function verifyGroupAccess(groupId: string, userId: string) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) return null;
  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: group.orgId, userId } },
  });
  return orgMember ? group : null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ groupId: string; repoId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId, repoId } = await params;
  const group = await verifyGroupAccess(groupId, session.user.id);
  if (!group) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { name, url, branches, backendCommands, notes } = body;

  const repo = await prisma.groupRepo.update({
    where: { id: repoId },
    data: {
      ...(name !== undefined && { name }),
      ...(url !== undefined && { url }),
      ...(branches !== undefined && { branches }),
      ...(backendCommands !== undefined && { backendCommands }),
      ...(notes !== undefined && { notes }),
    },
  });

  return NextResponse.json(repo);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ groupId: string; repoId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId, repoId } = await params;
  const group = await verifyGroupAccess(groupId, session.user.id);
  if (!group) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.groupRepo.delete({ where: { id: repoId } });

  return NextResponse.json({ success: true });
}
