import { prisma } from "@/lib/prisma";
import { ROLE_DEFAULTS, ALL_PERMISSIONS } from "@/lib/permissions-shared";
import type { Permission } from "@/lib/permissions-shared";

export { PERMISSIONS, ROLE_DEFAULTS, ALL_PERMISSIONS } from "@/lib/permissions-shared";
export type { Permission } from "@/lib/permissions-shared";

type OrgRole = "OWNER" | "MANAGER" | "TL" | "MEMBER";

export async function hasPermission(
  userId: string,
  orgId: string,
  permission: Permission
): Promise<boolean> {
  const member = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId } },
  });
  if (!member || !member.isActive) return false;

  const override = await prisma.memberPermissionOverride.findUnique({
    where: { orgId_userId_permission: { orgId, userId, permission } },
  });

  if (override) {
    if (override.expiresAt && override.expiresAt < new Date()) {
      return ROLE_DEFAULTS[member.role as OrgRole]?.includes(permission) ?? false;
    }
    return override.granted;
  }

  return ROLE_DEFAULTS[member.role as OrgRole]?.includes(permission) ?? false;
}

export async function getEffectivePermissions(
  userId: string,
  orgId: string
): Promise<{ permission: Permission; source: "role" | "override"; granted: boolean }[]> {
  const member = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId } },
  });
  if (!member) return [];

  const roleDefaults = ROLE_DEFAULTS[member.role as OrgRole] ?? [];

  const overrides = await prisma.memberPermissionOverride.findMany({
    where: { orgId, userId },
  });

  const now = new Date();
  const activeOverrides = overrides.filter(
    (o) => !o.expiresAt || o.expiresAt > now
  );
  const overrideMap = new Map(activeOverrides.map((o) => [o.permission, o]));

  return ALL_PERMISSIONS.map((permission) => {
    const override = overrideMap.get(permission);
    if (override) {
      return { permission, source: "override" as const, granted: override.granted };
    }
    return {
      permission,
      source: "role" as const,
      granted: roleDefaults.includes(permission),
    };
  });
}
