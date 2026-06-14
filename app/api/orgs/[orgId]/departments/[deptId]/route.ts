import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getCallerMember(orgId: string, userId: string) {
  return prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId } },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orgId: string; deptId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId, deptId } = await params;

  const caller = await getCallerMember(orgId, session.user.id);
  if (!caller) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const department = await prisma.department.findUnique({
    where: { id: deptId },
    include: {
      manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
      groups: {
        select: { id: true, name: true, description: true },
      },
      members: {
        where: { isActive: true },
        include: {
          user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        },
      },
    },
  });

  if (!department || department.orgId !== orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(department);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orgId: string; deptId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId, deptId } = await params;

  const caller = await getCallerMember(orgId, session.user.id);
  if (!caller || !["OWNER", "MANAGER"].includes(caller.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const existing = await prisma.department.findUnique({ where: { id: deptId } });
  if (!existing || existing.orgId !== orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json();
  const { name, description, managerId } = body;

  if (managerId !== undefined && managerId !== null) {
    const managerMember = await prisma.organizationMember.findUnique({
      where: { orgId_userId: { orgId, userId: managerId } },
    });
    if (!managerMember) {
      return NextResponse.json({ error: "Manager must be an org member" }, { status: 400 });
    }
  }

  const department = await prisma.department.update({
    where: { id: deptId },
    data: {
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(managerId !== undefined && { managerId: managerId ?? null }),
    },
    include: {
      manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
      _count: { select: { groups: true, members: true } },
    },
  });

  return NextResponse.json(department);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ orgId: string; deptId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId, deptId } = await params;

  const caller = await getCallerMember(orgId, session.user.id);
  if (!caller || !["OWNER", "MANAGER"].includes(caller.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const existing = await prisma.department.findUnique({ where: { id: deptId } });
  if (!existing || existing.orgId !== orgId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.department.delete({ where: { id: deptId } });

  return NextResponse.json({ success: true });
}
