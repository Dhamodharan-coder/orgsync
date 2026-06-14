import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orgId: string; userId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId, userId } = await params;

  const callerMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId: session.user.id } },
  });
  if (!callerMember || !["OWNER", "MANAGER"].includes(callerMember.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { role, departmentId } = body;

  if (!role && departmentId === undefined) {
    return NextResponse.json({ error: "role or departmentId is required" }, { status: 400 });
  }

  const member = await prisma.organizationMember.update({
    where: { orgId_userId: { orgId, userId } },
    data: {
      ...(role !== undefined && { role }),
      ...(departmentId !== undefined && { departmentId: departmentId ?? null }),
    },
    include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
  });

  return NextResponse.json(member);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ orgId: string; userId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId, userId } = await params;

  const callerMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId: session.user.id } },
  });
  if (!callerMember || !["OWNER", "MANAGER"].includes(callerMember.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.organizationMember.update({
    where: { orgId_userId: { orgId, userId } },
    data: { isActive: false, leftAt: new Date() },
  });

  return NextResponse.json({ success: true });
}
