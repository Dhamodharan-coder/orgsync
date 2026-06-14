import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fullSync } from "@/lib/microsoft-graph";

export async function POST() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgMember = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id },
    include: { org: true },
    orderBy: { joinedAt: "asc" },
  });

  if (!orgMember || (orgMember.role !== "OWNER" && orgMember.role !== "MANAGER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { org } = orgMember;
  if (!org.microsoftTenantId) {
    return NextResponse.json({ error: "No Microsoft tenant configured" }, { status: 400 });
  }

  const result = await fullSync(org.microsoftTenantId, org.id);
  return NextResponse.json({ result });
}
