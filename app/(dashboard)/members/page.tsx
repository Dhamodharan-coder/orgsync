import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { RoleSelect } from "@/components/members/RoleSelect";
import { InviteMemberDialog } from "@/components/members/InviteMemberDialog";
import { MemberActionsCell } from "@/components/members/MemberActionsCell";
import { PendingInvitesList } from "@/components/members/PendingInvitesList";

export default async function MembersPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const orgMember = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id },
    include: { org: true },
    orderBy: { joinedAt: "asc" },
  });

  if (!orgMember) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        You are not part of any organization.
      </div>
    );
  }

  const { orgId, role: currentUserRole } = orgMember;
  const isOwner = currentUserRole === "OWNER";
  const isManager = currentUserRole === "MANAGER" || isOwner;

  const [allMembers, departments, pendingInvites] = await Promise.all([
    prisma.organizationMember.findMany({
      where: { orgId },
      include: { user: true },
      orderBy: { joinedAt: "asc" },
    }),
    prisma.department.findMany({
      where: { orgId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    isManager
      ? prisma.invite.findMany({
          where: { orgId, usedAt: null, expiresAt: { gt: new Date() } },
          include: { invitedBy: { select: { id: true, name: true, email: true } } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  const activeMembers = allMembers.filter((m) => m.isActive);
  const formerMembers = allMembers.filter((m) => !m.isActive);

  const roleColors: Record<string, string> = {
    OWNER: "bg-yellow-100 text-yellow-700",
    MANAGER: "bg-indigo-100 text-indigo-700",
    TL: "bg-purple-100 text-purple-700",
    MEMBER: "bg-gray-100 text-gray-700",
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Team Members</h1>
          <p className="mt-1 text-sm text-gray-500">
            {activeMembers.length} active member{activeMembers.length !== 1 ? "s" : ""} in{" "}
            {orgMember.org.name}
          </p>
        </div>
        {isManager && (
          <InviteMemberDialog orgId={orgId} isOwner={isOwner} departments={departments} />
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10"></TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
              {isManager && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {activeMembers.map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={m.user.avatarUrl ?? undefined} alt={m.user.name ?? ""} />
                    <AvatarFallback>
                      {(m.user.name ?? m.user.email).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </TableCell>
                <TableCell className="font-medium text-gray-900">{m.user.name ?? "—"}</TableCell>
                <TableCell className="text-gray-500">{m.user.email}</TableCell>
                <TableCell>
                  {isManager && m.userId !== session.user.id ? (
                    <RoleSelect orgId={orgId} userId={m.userId} currentRole={m.role} />
                  ) : (
                    <Badge className={roleColors[m.role] ?? "bg-gray-100 text-gray-700"}>
                      {m.role}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-gray-500 text-sm">
                  {new Date(m.joinedAt).toLocaleDateString()}
                </TableCell>
                {isManager && (
                  <TableCell className="text-right">
                    {m.userId !== session.user.id && (
                      <MemberActionsCell
                        orgId={orgId}
                        userId={m.userId}
                        userName={m.user.name ?? m.user.email}
                        memberRole={m.role}
                      />
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {formerMembers.length > 0 && (
        <details className="group">
          <summary className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors cursor-pointer list-none">
            <svg
              className="h-4 w-4 transition-transform group-open:rotate-180"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
            Former members ({formerMembers.length})
          </summary>
          <div className="mt-3">
            <div className="rounded-xl border border-gray-200 bg-gray-50 shadow-sm overflow-hidden opacity-75">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10"></TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Left on</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {formerMembers.map((m) => (
                    <TableRow key={m.id} className="text-gray-400">
                      <TableCell>
                        <Avatar className="h-8 w-8 grayscale">
                          <AvatarImage src={m.user.avatarUrl ?? undefined} alt={m.user.name ?? ""} />
                          <AvatarFallback>
                            {(m.user.name ?? m.user.email).charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell className="font-medium text-gray-400">{m.user.name ?? "—"}</TableCell>
                      <TableCell className="text-gray-400">{m.user.email}</TableCell>
                      <TableCell>
                        <Badge className="bg-gray-100 text-gray-400">{m.role}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-400 text-sm">
                        {m.leftAt ? new Date(m.leftAt).toLocaleDateString() : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </details>
      )}

      {isManager && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">Pending Invitations</h2>
          <PendingInvitesList
            orgId={orgId}
            invites={pendingInvites.map((i) => ({
              id: i.id,
              email: i.email,
              role: i.role,
              expiresAt: i.expiresAt.toISOString(),
              createdAt: i.createdAt.toISOString(),
              invitedBy: { name: i.invitedBy.name, email: i.invitedBy.email },
            }))}
          />
        </div>
      )}
    </div>
  );
}
