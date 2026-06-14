import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const memberships = await prisma.organizationMember.findMany({
    where: { userId: session.user.id },
    include: { org: true },
    orderBy: { joinedAt: "asc" },
  });

  return NextResponse.json(memberships.map((m) => ({ ...m.org, role: m.role })));
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { name, slug } = body;

  if (!name || !slug) {
    return NextResponse.json({ error: "name and slug are required" }, { status: 400 });
  }

  const existing = await prisma.organization.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: "Slug already taken" }, { status: 409 });
  }

  const [org] = await prisma.$transaction([
    prisma.organization.create({
      data: {
        name,
        slug,
        members: {
          create: { userId: session.user.id, role: "OWNER" },
        },
      },
    }),
    prisma.user.update({
      where: { id: session.user.id },
      data: { canCreateOrg: true },
    }),
  ]);

  return NextResponse.json(org, { status: 201 });
}
