import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const orgId = searchParams.get("orgId");

  if (!orgId) return NextResponse.json({ error: "orgId is required" }, { status: 400 });

  // Verify caller belongs to org
  const callerMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId: session.user.id } },
  });
  if (!callerMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const groups = await prisma.group.findMany({
    where: { orgId },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(groups);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { orgId, name, description, members } = body;

  if (!orgId || !name) {
    return NextResponse.json({ error: "orgId and name are required" }, { status: 400 });
  }

  const callerMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId: session.user.id } },
  });
  if (!callerMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const group = await prisma.group.create({
    data: {
      orgId,
      name,
      description,
      createdByUserId: session.user.id,
      members: members?.length
        ? {
            create: members.map((m: { userId: string; role?: string }) => ({
              userId: m.userId,
              role: m.role ?? "MEMBER",
            })),
          }
        : undefined,
    },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      },
    },
  });

  return NextResponse.json(group, { status: 201 });
}
