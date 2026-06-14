import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ token: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any;

export async function GET(_request: Request, { params }: Params) {
  const { token } = await params;

  const invite = await db.invite.findUnique({
    where: { token },
    include: {
      org: { select: { id: true, name: true, slug: true } },
      invitedBy: { select: { id: true, name: true, email: true } },
    },
  });

  if (!invite) {
    return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  }

  if (invite.usedAt) {
    return NextResponse.json({ error: "Invite already used" }, { status: 410 });
  }

  if (invite.expiresAt < new Date()) {
    return NextResponse.json({ error: "Invite expired" }, { status: 410 });
  }

  return NextResponse.json({
    invite: {
      email: invite.email,
      role: invite.role,
      orgName: invite.org.name,
      orgSlug: invite.org.slug,
      inviterName: invite.invitedBy?.name ?? invite.invitedBy?.email ?? "Someone",
      expiresAt: invite.expiresAt,
    },
  });
}

export async function POST(request: Request, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { token } = await params;

  const invite = await db.invite.findUnique({
    where: { token },
    include: {
      org: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!invite) {
    return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  }

  if (invite.usedAt) {
    return NextResponse.json({ error: "Invite already used" }, { status: 410 });
  }

  if (invite.expiresAt < new Date()) {
    return NextResponse.json({ error: "Invite expired" }, { status: 410 });
  }

  if (invite.email.toLowerCase() !== session.user.email.toLowerCase()) {
    return NextResponse.json(
      { error: "This invite was sent to a different email address" },
      { status: 403 }
    );
  }

  const existingMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: invite.orgId, userId: session.user.id } },
  });

  await db.$transaction([
    existingMember
      ? // Reactivate soft-deleted membership (or update role if already active)
        db.organizationMember.update({
          where: { orgId_userId: { orgId: invite.orgId, userId: session.user.id } },
          data: {
            isActive: true,
            leftAt: null,
            role: invite.role,
            ...(invite.departmentId ? { departmentId: invite.departmentId } : {}),
          },
        })
      : db.organizationMember.create({
          data: {
            orgId: invite.orgId,
            userId: session.user.id,
            role: invite.role,
            ...(invite.departmentId ? { departmentId: invite.departmentId } : {}),
          },
        }),
    db.invite.update({
      where: { token },
      data: { usedAt: new Date() },
    }),
  ]);

  return NextResponse.json({ orgId: invite.orgId, orgSlug: invite.org.slug });
}
