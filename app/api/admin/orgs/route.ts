import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") ?? "";

  const orgs = await prisma.organization.findMany({
    where: search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { slug: { contains: search, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: {
      members: {
        where: { isActive: true },
        include: { user: { select: { id: true, name: true, email: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const result = orgs.map((org) => {
    const owner = org.members.find((m) => m.role === "OWNER");
    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      plan: org.plan,
      microsoftTenantId: org.microsoftTenantId,
      createdAt: org.createdAt,
      memberCount: org.members.length,
      owner: owner?.user ?? null,
    };
  });

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { name, slug, ownerEmail } = body;

  if (!name || !slug || !ownerEmail) {
    return NextResponse.json({ error: "name, slug, and ownerEmail are required" }, { status: 400 });
  }

  const owner = await prisma.user.findUnique({ where: { email: ownerEmail } });
  if (!owner) {
    return NextResponse.json({ error: "User not found with that email" }, { status: 404 });
  }

  const existing = await prisma.organization.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: "Slug already in use" }, { status: 409 });
  }

  const org = await prisma.organization.create({
    data: {
      name,
      slug,
      members: {
        create: {
          userId: owner.id,
          role: "OWNER",
          isActive: true,
        },
      },
    },
  });

  return NextResponse.json(org, { status: 201 });
}
