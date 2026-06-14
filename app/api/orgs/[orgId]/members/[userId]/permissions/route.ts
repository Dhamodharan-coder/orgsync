import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS, ROLE_DEFAULTS } from "@/lib/permissions";

type OrgRole = "OWNER" | "MANAGER" | "TL" | "MEMBER";

async function getCallerMember(orgId: string, userId: string) {
  return prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId } },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orgId: string; userId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId, userId } = await params;

  const caller = await getCallerMember(orgId, session.user.id);
  if (!caller || !["OWNER", "MANAGER"].includes(caller.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const member = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId } },
  });
  if (!member) return NextResponse.json({ error: "Member not found" }, { status: 404 });

  const overrides = await prisma.memberPermissionOverride.findMany({
    where: { orgId, userId },
    include: {
      grantedBy: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({
    role: member.role,
    roleDefaults: ROLE_DEFAULTS[member.role as OrgRole] ?? [],
    overrides,
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ orgId: string; userId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId, userId } = await params;

  const caller = await getCallerMember(orgId, session.user.id);
  if (!caller || !["OWNER", "MANAGER"].includes(caller.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const target = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId } },
  });
  if (!target) return NextResponse.json({ error: "Member not found" }, { status: 404 });
  if (target.role === "OWNER") {
    return NextResponse.json({ error: "Cannot set overrides for OWNER role members" }, { status: 400 });
  }

  const body = await request.json();
  const { permission, granted, expiresAt } = body;

  if (!permission || typeof granted !== "boolean") {
    return NextResponse.json({ error: "permission and granted are required" }, { status: 400 });
  }

  if (!Object.values(PERMISSIONS).includes(permission)) {
    return NextResponse.json({ error: "Invalid permission" }, { status: 400 });
  }

  const override = await prisma.memberPermissionOverride.upsert({
    where: { orgId_userId_permission: { orgId, userId, permission } },
    create: {
      orgId,
      userId,
      permission,
      granted,
      grantedById: session.user.id,
      ...(expiresAt ? { expiresAt: new Date(expiresAt) } : {}),
    },
    update: {
      granted,
      grantedById: session.user.id,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
    include: {
      grantedBy: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ override });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ orgId: string; userId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId, userId } = await params;

  const caller = await getCallerMember(orgId, session.user.id);
  if (!caller || !["OWNER", "MANAGER"].includes(caller.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const permission = searchParams.get("permission");
  if (!permission) return NextResponse.json({ error: "permission query param required" }, { status: 400 });

  await prisma.memberPermissionOverride.deleteMany({
    where: { orgId, userId, permission },
  });

  return NextResponse.json({ success: true });
}
