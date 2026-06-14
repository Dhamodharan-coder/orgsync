import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import {
  LayoutDashboard,
  Users,
  Kanban,
  UserCheck,
  Settings,
  Bell,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NotificationBell } from "@/components/shared/NotificationBell";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { OrgSwitcher } from "@/components/shared/OrgSwitcher";

const memberNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/groups", label: "Groups", icon: Users },
  { href: "/sprint-board", label: "Sprint Board", icon: Kanban },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

const ownerNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/groups", label: "Groups", icon: Users },
  { href: "/sprint-board", label: "Sprint Board", icon: Kanban },
  { href: "/members", label: "Members", icon: UserCheck },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  // Resolve which org to show — prefer cookie, fall back to earliest membership
  const cookieStore = await cookies();
  const cookieOrgId = cookieStore.get("currentOrgId")?.value;

  const orgMember = await (async () => {
    if (cookieOrgId) {
      const m = await prisma.organizationMember.findUnique({
        where: { orgId_userId: { orgId: cookieOrgId, userId: session.user.id } },
        include: { org: true },
      });
      if (m?.isActive) return m;
    }
    return prisma.organizationMember.findFirst({
      where: { userId: session.user.id, isActive: true },
      include: { org: true },
      orderBy: { joinedAt: "asc" },
    });
  })();

  if (!orgMember) {
    redirect("/onboarding");
  }

  const currentOrg = orgMember.org;
  const isOwner = orgMember.role === "OWNER";

  // Fetch all orgs for the switcher
  const allOrgs = await prisma.organizationMember.findMany({
    where: { userId: session.user.id, isActive: true },
    include: { org: true },
    orderBy: { joinedAt: "asc" },
  });

  const orgs = allOrgs.map((m) => m.org);
  const navItems = isOwner ? ownerNavItems : memberNavItems;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-gray-900 text-white">
        {/* Logo */}
        <div className="flex h-16 items-center px-6 border-b border-gray-700">
          <span className="text-2xl font-bold text-indigo-400 tracking-tight">
            OrgSync
          </span>
        </div>

        {/* Org name badge */}
        <div className="px-4 pt-3 pb-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            {currentOrg.name}
          </p>
          {isOwner && (
            <span className="mt-0.5 inline-block rounded bg-indigo-700 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200 uppercase tracking-wide">
              Admin
            </span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-300 transition-colors hover:bg-gray-700 hover:text-white group"
            >
              <Icon className="h-5 w-5 flex-shrink-0 text-gray-400 group-hover:text-white" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Bottom user section */}
        <div className="border-t border-gray-700 p-4 space-y-0.5">
          <p className="text-xs font-medium text-gray-300 truncate">
            {session.user.name}
          </p>
          <p className="text-xs text-gray-500 truncate">
            {session.user.email}
          </p>
          <p className="text-xs text-gray-600 capitalize">
            {orgMember.role.toLowerCase()}
          </p>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col ml-64 min-w-0">
        {/* Top header */}
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-white px-6 shadow-sm border-b border-gray-200">
          <div className="flex items-center gap-4">
            {currentOrg && (
              <OrgSwitcher
                currentOrgId={currentOrg.id}
                currentOrgName={currentOrg.name}
                orgs={orgs.map((o) => ({ id: o.id, name: o.name }))}
              />
            )}
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            <UserAvatar
              name={session.user.name ?? "User"}
              email={session.user.email ?? ""}
              image={session.user.image ?? undefined}
            />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
