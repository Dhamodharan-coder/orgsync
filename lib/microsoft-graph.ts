import { ClientSecretCredential } from "@azure/identity";
import { TokenCredentialAuthenticationProvider } from "@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials";
import { Client } from "@microsoft/microsoft-graph-client";
import { prisma } from "@/lib/prisma";

function getGraphClient(tenantId: string): Client {
  const credential = new ClientSecretCredential(
    tenantId,
    process.env.AZURE_AD_CLIENT_ID!,
    process.env.AZURE_AD_CLIENT_SECRET!
  );
  const authProvider = new TokenCredentialAuthenticationProvider(credential, {
    scopes: ["https://graph.microsoft.com/.default"],
  });
  return Client.initWithMiddleware({ authProvider });
}

export async function syncUsersFromTenant(
  tenantId: string,
  orgId: string
): Promise<{ synced: number; errors: number }> {
  const client = getGraphClient(tenantId);
  let synced = 0;
  let errors = 0;
  let nextLink: string | undefined = "/users?$select=id,displayName,mail,userPrincipalName";

  while (nextLink) {
    let page: { value: Record<string, string>[]; "@odata.nextLink"?: string };
    try {
      page = await client.api(nextLink).get();
    } catch (err) {
      console.error("[microsoft-graph] Failed to fetch users page:", err);
      break;
    }

    for (const msUser of page.value ?? []) {
      const email = msUser.mail ?? msUser.userPrincipalName;
      if (!email) continue;
      try {
        const user = await prisma.user.upsert({
          where: { email },
          update: { name: msUser.displayName ?? undefined, microsoftId: msUser.id },
          create: {
            email,
            name: msUser.displayName ?? undefined,
            microsoftId: msUser.id,
          },
        });
        await prisma.organizationMember.upsert({
          where: { orgId_userId: { orgId, userId: user.id } },
          update: { isActive: true },
          create: { orgId, userId: user.id, role: "MEMBER" },
        });
        synced++;
      } catch (err) {
        console.error(`[microsoft-graph] Error upserting user ${email}:`, err);
        errors++;
      }
    }

    nextLink = page["@odata.nextLink"];
  }

  return { synced, errors };
}

export async function syncGroupsFromTenant(
  tenantId: string,
  orgId: string
): Promise<{ synced: number; errors: number }> {
  const client = getGraphClient(tenantId);
  let synced = 0;
  let errors = 0;
  let nextLink: string | undefined = "/groups?$select=id,displayName,description";

  while (nextLink) {
    let page: { value: Record<string, string>[]; "@odata.nextLink"?: string };
    try {
      page = await client.api(nextLink).get();
    } catch (err) {
      console.error("[microsoft-graph] Failed to fetch groups page:", err);
      break;
    }

    for (const msGroup of page.value ?? []) {
      try {
        const dept = await prisma.department.upsert({
          where: { id: msGroup.id },
          update: { name: msGroup.displayName, description: msGroup.description ?? null },
          create: {
            id: msGroup.id,
            orgId,
            name: msGroup.displayName,
            description: msGroup.description ?? null,
          },
        });

        let membersNextLink: string | undefined = `/groups/${msGroup.id}/members?$select=id,mail,userPrincipalName`;
        while (membersNextLink) {
          let membersPage: { value: Record<string, string>[]; "@odata.nextLink"?: string };
          try {
            membersPage = await client.api(membersNextLink).get();
          } catch {
            break;
          }
          for (const msMember of membersPage.value ?? []) {
            const email = msMember.mail ?? msMember.userPrincipalName;
            if (!email) continue;
            try {
              const user = await prisma.user.findUnique({ where: { email } });
              if (user) {
                await prisma.organizationMember.updateMany({
                  where: { orgId, userId: user.id },
                  data: { departmentId: dept.id },
                });
              }
            } catch (err) {
              console.error(`[microsoft-graph] Error updating dept member ${email}:`, err);
            }
          }
          membersNextLink = membersPage["@odata.nextLink"];
        }
        synced++;
      } catch (err) {
        console.error(`[microsoft-graph] Error upserting group ${msGroup.displayName}:`, err);
        errors++;
      }
    }

    nextLink = page["@odata.nextLink"];
  }

  return { synced, errors };
}

export async function fullSync(
  tenantId: string,
  orgId: string
): Promise<{ users: { synced: number; errors: number }; groups: { synced: number; errors: number } }> {
  const users = await syncUsersFromTenant(tenantId, orgId);
  const groups = await syncGroupsFromTenant(tenantId, orgId);
  return { users, groups };
}
