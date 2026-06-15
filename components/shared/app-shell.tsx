"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/store";
import { cn } from "@/lib/utils";
import {
  CalendarCheck, LayoutDashboard, Users, History,
  Bell, ClipboardList, Menu, X,
} from "lucide-react";
import { useState } from "react";
import { RoleSwitcher } from "./role-switcher";

const NAV_ITEMS = [
  { href: "/ss",       label: "My Request",     icon: CalendarCheck,  roles: ["ss"] },
  { href: "/pm",       label: "PM Dashboard",   icon: LayoutDashboard,roles: ["pm"] },
  { href: "/resource", label: "Availability",   icon: Users,          roles: ["pm", "admin"] },
  { href: "/admin",    label: "Admin Overview", icon: ClipboardList,  roles: ["admin"] },
  { href: "/history",  label: "History",        icon: History,        roles: ["pm", "admin", "ss"] },
];

const ROLE_COLOR: Record<string, string> = {
  admin: "bg-purple-100 text-purple-700",
  pm:    "bg-teal-100 text-teal-700",
  ss:    "bg-indigo-100 text-indigo-700",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { currentUserId, getUserById, getUnreadCount } = useStore();
  const user = getUserById(currentUserId);
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const unread = user ? getUnreadCount(user.id) : 0;

  const visibleNav = NAV_ITEMS.filter((n) => !user || n.roles.includes(user.role));

  const NavLinks = () => (
    <>
      {visibleNav.map((item) => {
        const Icon = item.icon;
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
              active
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="fixed top-0 left-0 right-0 z-40 h-14 bg-white border-b border-slate-200 flex items-center px-4 gap-3">
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
            <CalendarCheck className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold text-sm hidden sm:block">Alignment Scheduler</span>
        </Link>

        <div className="flex-1" />

        {user && (
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Bell className="h-5 w-5 text-slate-500" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unread}
                </span>
              )}
            </div>
            <div className={cn("text-xs font-semibold px-2 py-1 rounded-lg", ROLE_COLOR[user.role] ?? "bg-slate-100 text-slate-600")}>
              {user.role.toUpperCase()}
            </div>
            <span className="text-sm font-medium text-slate-800 hidden sm:block">{user.name}</span>
          </div>
        )}
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/20 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <div className="flex pt-14">
        <aside className={cn(
          "fixed left-0 top-14 bottom-0 z-30 w-56 bg-white border-r border-slate-200 p-3 flex flex-col gap-1 transition-transform duration-200",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}>
          <NavLinks />
        </aside>

        <main className="flex-1 md:ml-56 min-h-[calc(100vh-56px)] p-4 md:p-6">
          {children}
        </main>
      </div>

      <RoleSwitcher />
    </div>
  );
}
