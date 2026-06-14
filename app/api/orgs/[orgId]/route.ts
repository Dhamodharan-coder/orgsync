import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOrgMember(orgId: string, userId: string) {
  return prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId } },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orgId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId } = await params;

  const member = await getOrgMember(orgId, session.user.id);
  if (!member) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const org = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!org) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(org);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orgId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId } = await params;

  const member = await getOrgMember(orgId, session.user.id);
  if (!member || (member.role !== "MANAGER" && member.role !== "OWNER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { name, logoUrl, microsoftTenantId, smtpHost, smtpPort, smtpUser, smtpPass, smtpFrom } = body;

  const org = await prisma.organization.update({
    where: { id: orgId },
    data: {
      ...(name !== undefined && { name }),
      ...(logoUrl !== undefined && { logoUrl }),
      ...(microsoftTenantId !== undefined && { microsoftTenantId }),
      ...(smtpHost !== undefined && { smtpHost }),
      ...(smtpPort !== undefined && { smtpPort: Number(smtpPort) }),
      ...(smtpUser !== undefined && { smtpUser }),
      ...(smtpPass !== undefined && { smtpPass }),
      ...(smtpFrom !== undefined && { smtpFrom }),
    },
  });

  return NextResponse.json(org);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ orgId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId } = await params;

  const member = await getOrgMember(orgId, session.user.id);
  if (!member || (member.role !== "MANAGER" && member.role !== "OWNER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.organization.delete({ where: { id: orgId } });

  return NextResponse.json({ success: true });
}
