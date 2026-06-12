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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId } = await params;
  const group = await verifyGroupAccess(groupId, session.user.id);
  if (!group) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const repos = await prisma.groupRepo.findMany({
    where: { groupId },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ repos });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId } = await params;
  const group = await verifyGroupAccess(groupId, session.user.id);
  if (!group) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { name, url, branches, backendCommands, notes } = body;

  if (!name || !url) {
    return NextResponse.json({ error: "name and url are required" }, { status: 400 });
  }

  const repo = await prisma.groupRepo.create({
    data: {
      groupId,
      name,
      url,
      branches: branches ?? [],
      backendCommands: backendCommands ?? [],
      notes,
    },
  });

  return NextResponse.json({ repo }, { status: 201 });
}
