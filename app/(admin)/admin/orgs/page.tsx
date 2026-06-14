import { prisma } from "@/lib/prisma";
import { OrgList } from "@/components/admin/OrgList";

export default async function AdminOrgsPage() {
  const orgs = await prisma.organization.findMany({
    include: {
      members: {
        where: { isActive: true },
        include: { user: { select: { id: true, name: true, email: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const data = orgs.map((org) => {
    const owner = org.members.find((m) => m.role === "OWNER");
    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      plan: org.plan ?? "FREE",
      memberCount: org.members.length,
      createdAt: org.createdAt.toISOString(),
      owner: owner?.user ?? null,
    };
  });

  return <OrgList initialOrgs={data} />;
}
