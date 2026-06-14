import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendInviteEmail } from "@/lib/email";

type Params = { params: Promise<{ orgId: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any;

async function getCallerMember(orgId: string, userId: string) {
  return db.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId } },
  });
}

function isManagerOrOwner(role: string) {
  return role === "MANAGER" || role === "OWNER";
}

export async function GET(_request: Request, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId } = await params;

  const caller = await getCallerMember(orgId, session.user.id);
  if (!caller || !isManagerOrOwner(caller.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const invites = await db.invite.findMany({
    where: { orgId },
    include: {
      invitedBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  const enriched = invites.map((invite: Record<string, unknown>) => ({
    ...invite,
    isExpired: (invite.expiresAt as Date) < now && !invite.usedAt,
    isUsed: !!invite.usedAt,
    isPending: !invite.usedAt && (invite.expiresAt as Date) >= now,
  }));

  return NextResponse.json({ invites: enriched });
}

export async function POST(request: Request, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId } = await params;

  const caller = await getCallerMember(orgId, session.user.id);
  if (!caller || !isManagerOrOwner(caller.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { email, role, departmentId } = body;

  if (!email) return NextResponse.json({ error: "email is required" }, { status: 400 });
  if (!role) return NextResponse.json({ error: "role is required" }, { status: 400 });
  if (role === "OWNER") {
    return NextResponse.json({ error: "Cannot invite someone as OWNER" }, { status: 400 });
  }

  const org = await db.organization.findUnique({
    where: { id: orgId },
    select: { id: true, name: true },
  });
  if (!org) return NextResponse.json({ error: "Organization not found" }, { status: 404 });

  const existingUser = await db.user.findUnique({ where: { email } });
  if (existingUser) {
    const existingMember = await db.organizationMember.findUnique({
      where: { orgId_userId: { orgId, userId: existingUser.id } },
    });
    // Block only if actively a member — soft-deleted (isActive: false) can be re-invited
    if (existingMember?.isActive) {
      return NextResponse.json({ error: "User is already a member" }, { status: 409 });
    }
  }

  const now = new Date();
  const pendingInvite = await db.invite.findFirst({
    where: { orgId, email, usedAt: null, expiresAt: { gt: now } },
  });
  if (pendingInvite) {
    return NextResponse.json({ error: "Invite already sent to this email" }, { status: 409 });
  }

  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const invite = await db.invite.create({
    data: {
      orgId,
      email,
      role,
      departmentId: departmentId ?? null,
      invitedById: session.user.id,
      expiresAt,
    },
    include: {
      invitedBy: { select: { id: true, name: true, email: true } },
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const inviteUrl = `${appUrl}/invite/${invite.token}`;

  try {
    await sendInviteEmail({
      to: email,
      orgName: org.name,
      inviterName: session.user.name ?? session.user.email,
      inviteUrl,
      role,
      orgId,
    });
  } catch (err) {
    console.error("Failed to send invite email:", err);
  }

  return NextResponse.json({ invite }, { status: 201 });
}

export async function DELETE(request: Request, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId } = await params;

  const caller = await getCallerMember(orgId, session.user.id);
  if (!caller || !isManagerOrOwner(caller.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id query param is required" }, { status: 400 });

  const invite = await db.invite.findUnique({ where: { id } });
  if (!invite || invite.orgId !== orgId) {
    return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  }

  await db.invite.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
