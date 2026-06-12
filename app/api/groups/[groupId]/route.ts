import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getGroupWithAccess(groupId: string, userId: string) {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } } },
      repos: true,
    },
  });
  if (!group) return { group: null, orgMember: null, groupMember: null };

  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: group.orgId, userId } },
  });
  const groupMember = group.members.find((m) => m.userId === userId) ?? null;

  return { group, orgMember, groupMember };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId } = await params;
  const { group, orgMember } = await getGroupWithAccess(groupId, session.user.id);

  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!orgMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  return NextResponse.json(group);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId } = await params;
  const { group, orgMember, groupMember } = await getGroupWithAccess(groupId, session.user.id);

  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isManager = orgMember?.role === "MANAGER";
  const isLead = groupMember?.role === "LEAD";
  if (!isManager && !isLead) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { name, description } = body;

  const updated = await prisma.group.update({
    where: { id: groupId },
    data: {
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId } = await params;
  const { group, orgMember } = await getGroupWithAccess(groupId, session.user.id);

  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!orgMember || orgMember.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.group.delete({ where: { id: groupId } });

  return NextResponse.json({ success: true });
}
