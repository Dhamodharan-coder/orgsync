import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = new Date();
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalUsers, totalOrgs, totalActiveMembers, newUsersThisWeek, newOrgsThisMonth] =
    await Promise.all([
      prisma.user.count(),
      prisma.organization.count(),
      prisma.organizationMember.count({ where: { isActive: true } }),
      prisma.user.count({ where: { createdAt: { gte: oneWeekAgo } } }),
      prisma.organization.count({ where: { createdAt: { gte: startOfMonth } } }),
    ]);

  return NextResponse.json({
    totalUsers,
    totalOrgs,
    totalActiveMembers,
    newUsersThisWeek,
    newOrgsThisMonth,
  });
}
