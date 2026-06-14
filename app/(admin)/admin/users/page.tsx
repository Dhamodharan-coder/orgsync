import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserPermissionToggles } from "@/components/admin/UserPermissionToggles";

export default async function AdminUsersPage() {
  const session = await auth();

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      isSuperAdmin: true,
      canCreateOrg: true,
      createdAt: true,
      orgs: { where: { isActive: true }, select: { orgId: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Users</h1>
        <p className="text-gray-500 mt-1">{users.length} total users</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-semibold text-gray-600">User</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600">Orgs</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600">Can Create Org</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600">Super Admin</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600">Joined</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelf = user.id === session?.user?.id;
                  const initials = (user.name ?? user.email)
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2);

                  return (
                    <tr key={user.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            {user.avatarUrl && <AvatarImage src={user.avatarUrl} />}
                            <AvatarFallback className="text-xs bg-indigo-100 text-indigo-700">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900">
                              {user.name ?? "—"}
                              {isSelf && (
                                <span className="ml-1.5 text-xs text-indigo-500 font-normal">(you)</span>
                              )}
                            </p>
                            <p className="text-xs text-gray-400">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-600">
                        {user.orgs.length}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {user.canCreateOrg ? (
                          <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-0 text-xs">
                            Yes
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs text-gray-400">
                            No
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {user.isSuperAdmin ? (
                          <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100 border-0 text-xs">
                            Admin
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs text-gray-400">
                            No
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {user.createdAt.toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <UserPermissionToggles
                          userId={user.id}
                          canCreateOrg={user.canCreateOrg}
                          isSuperAdmin={user.isSuperAdmin}
                          isSelf={isSelf}
                        />
                      </td>
                    </tr>
                  );
                })}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                      No users found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
