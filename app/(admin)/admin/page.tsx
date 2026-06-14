import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Users, UserCheck, TrendingUp } from "lucide-react";

export default async function AdminDashboardPage() {
  const now = new Date();
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalOrgs,
    totalUsers,
    totalActiveMembers,
    newUsersThisWeek,
    recentOrgs,
    recentUsers,
  ] = await Promise.all([
    prisma.organization.count(),
    prisma.user.count(),
    prisma.organizationMember.count({ where: { isActive: true } }),
    prisma.user.count({ where: { createdAt: { gte: oneWeekAgo } } }),
    prisma.organization.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        members: { where: { isActive: true }, select: { id: true } },
      },
    }),
    prisma.user.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        orgs: { where: { isActive: true }, select: { orgId: true } },
      },
    }),
  ]);

  const stats = [
    { label: "Total Organizations", value: totalOrgs, icon: Building2, color: "text-indigo-600" },
    { label: "Total Users", value: totalUsers, icon: Users, color: "text-purple-600" },
    { label: "Active Members", value: totalActiveMembers, icon: UserCheck, color: "text-green-600" },
    { label: "New This Week", value: newUsersThisWeek, icon: TrendingUp, color: "text-orange-600" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">System overview and recent activity</p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">{label}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
                </div>
                <Icon className={`h-8 w-8 ${color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Organizations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <div className="grid grid-cols-4 gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 border-b">
                <span className="col-span-2">Name / Slug</span>
                <span className="text-center">Members</span>
                <span className="text-right">Created</span>
              </div>
              {recentOrgs.map((org) => (
                <div key={org.id} className="grid grid-cols-4 gap-2 items-center py-2.5 border-b border-gray-50">
                  <div className="col-span-2 min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">{org.name}</p>
                    <p className="text-xs text-gray-400 truncate">{org.slug}</p>
                  </div>
                  <p className="text-sm text-center text-gray-600">{org.members.length}</p>
                  <p className="text-xs text-right text-gray-400">
                    {org.createdAt.toLocaleDateString()}
                  </p>
                </div>
              ))}
              {recentOrgs.length === 0 && (
                <p className="text-sm text-gray-400 py-4 text-center">No organizations yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 border-b">
                <span className="col-span-2">Name / Email</span>
                <span className="text-right">Joined</span>
              </div>
              {recentUsers.map((user) => (
                <div key={user.id} className="grid grid-cols-3 gap-2 items-center py-2.5 border-b border-gray-50">
                  <div className="col-span-2 min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">{user.name ?? "—"}</p>
                    <p className="text-xs text-gray-400 truncate">{user.email}</p>
                  </div>
                  <p className="text-xs text-right text-gray-400">
                    {user.createdAt.toLocaleDateString()}
                  </p>
                </div>
              ))}
              {recentUsers.length === 0 && (
                <p className="text-sm text-gray-400 py-4 text-center">No users yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
