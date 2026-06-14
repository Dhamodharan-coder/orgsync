import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orgId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId } = await params;

  const caller = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId: session.user.id } },
  });
  if (!caller) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const departments = await prisma.department.findMany({
    where: { orgId },
    include: {
      manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
      _count: { select: { groups: true, members: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(departments);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ orgId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId } = await params;

  const caller = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId: session.user.id } },
  });
  if (!caller || !["OWNER", "MANAGER"].includes(caller.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { name, description, managerId } = body;

  if (!name) return NextResponse.json({ error: "name is required" }, { status: 400 });

  if (managerId) {
    const managerMember = await prisma.organizationMember.findUnique({
      where: { orgId_userId: { orgId, userId: managerId } },
    });
    if (!managerMember) {
      return NextResponse.json({ error: "Manager must be an org member" }, { status: 400 });
    }
  }

  const department = await prisma.department.create({
    data: {
      orgId,
      name,
      ...(description !== undefined && { description }),
      ...(managerId !== undefined && { managerId }),
    },
    include: {
      manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
      _count: { select: { groups: true, members: true } },
    },
  });

  return NextResponse.json({ department }, { status: 201 });
}
