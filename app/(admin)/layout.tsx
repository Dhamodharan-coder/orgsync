import { redirect } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Building2, Users, ArrowLeft } from "lucide-react";
import { requireSuperAdmin } from "@/lib/admin";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orgs", label: "Organizations", icon: Building2 },
  { href: "/admin/users", label: "Users", icon: Users },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireSuperAdmin();
  if (!admin) redirect("/dashboard");

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-indigo-950 text-white">
        <div className="flex h-16 items-center px-6 border-b border-indigo-800">
          <span className="text-xl font-bold text-indigo-300 tracking-tight">OrgSync Admin</span>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-indigo-200 transition-colors hover:bg-indigo-800 hover:text-white group"
            >
              <Icon className="h-5 w-5 flex-shrink-0 text-indigo-400 group-hover:text-white" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="border-t border-indigo-800 p-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-indigo-300 transition-colors hover:bg-indigo-800 hover:text-white group"
          >
            <ArrowLeft className="h-5 w-5 flex-shrink-0 text-indigo-400 group-hover:text-white" />
            Back to App
          </Link>
        </div>
      </aside>

      <main className="ml-64 flex-1 overflow-y-auto">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
