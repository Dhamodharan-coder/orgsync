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
import { AddMemberDialog } from "@/components/members/AddMemberDialog";
import { RoleSelect } from "@/components/members/RoleSelect";
import { RemoveMemberButton } from "@/components/members/RemoveMemberButton";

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

  const members = await prisma.organizationMember.findMany({
    where: { orgId },
    include: { user: true },
    orderBy: { joinedAt: "asc" },
  });

  const isManager = currentUserRole === "MANAGER";

  const roleColors: Record<string, string> = {
    MANAGER: "bg-indigo-100 text-indigo-700",
    TL: "bg-purple-100 text-purple-700",
    MEMBER: "bg-gray-100 text-gray-700",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Team Members</h1>
          <p className="mt-1 text-sm text-gray-500">
            {members.length} member{members.length !== 1 ? "s" : ""} in{" "}
            {orgMember.org.name}
          </p>
        </div>
        {isManager && (
          <AddMemberDialog orgId={orgId} />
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
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={m.user.avatarUrl ?? undefined} alt={m.user.name ?? ""} />
                    <AvatarFallback>
                      {(m.user.name ?? m.user.email).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </TableCell>
                <TableCell className="font-medium text-gray-900">
                  {m.user.name ?? "—"}
                </TableCell>
                <TableCell className="text-gray-500">{m.user.email}</TableCell>
                <TableCell>
                  {isManager && m.userId !== session.user.id ? (
                    <RoleSelect
                      orgId={orgId}
                      userId={m.userId}
                      currentRole={m.role}
                    />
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
                      <RemoveMemberButton orgId={orgId} userId={m.userId} userName={m.user.name ?? m.user.email} />
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
