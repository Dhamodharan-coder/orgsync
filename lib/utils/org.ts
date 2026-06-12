import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Returns the current active orgId for the authenticated user.
 * Reads from the "currentOrgId" cookie first; falls back to the user's
 * first org membership if the cookie is absent or invalid.
 *
 * @param cookieHeader  - Optional raw Cookie header string (e.g. from req.headers.get("cookie"))
 */
export async function getCurrentOrgId(
  cookieHeader?: string
): Promise<string | null> {
  // Try to parse orgId from cookie
  let cookieOrgId: string | null = null;

  if (cookieHeader) {
    const cookies = Object.fromEntries(
      cookieHeader.split(";").map((c) => {
        const [key, ...vals] = c.trim().split("=");
        return [key.trim(), decodeURIComponent(vals.join("=").trim())];
      })
    );
    cookieOrgId = cookies["currentOrgId"] ?? null;
  }

  // Get the current session to identify the user
  const session = await auth();
  if (!session?.user?.id) return null;

  const userId = session.user.id;

  if (cookieOrgId) {
    // Verify the user actually belongs to this org
    const member = await prisma.organizationMember.findFirst({
      where: { userId, orgId: cookieOrgId },
    });
    if (member) return cookieOrgId;
  }

  // Fall back to the user's first org
  const firstMembership = await prisma.organizationMember.findFirst({
    where: { userId },
    orderBy: { joinedAt: "asc" },
    select: { orgId: true },
  });

  return firstMembership?.orgId ?? null;
}

/**
 * Verifies that the currently authenticated user is a member of the given org.
 * Throws a Response (401/403) if the check fails — suitable for use in
 * App Router route handlers and server components.
 *
 * @returns { session, member } on success
 */
export async function requireOrgAccess(orgId: string) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Response("Unauthorized", { status: 401 });
  }

  const member = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id, orgId },
    include: { org: true },
  });

  if (!member) {
    throw new Response("Forbidden: you are not a member of this organization", {
      status: 403,
    });
  }

  return { session, member };
}
