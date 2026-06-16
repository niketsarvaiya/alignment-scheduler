"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/store";
import { cn } from "@/lib/utils";
import {
  CalendarCheck, LayoutDashboard, Users, History,
  Bell, ClipboardList,
} from "lucide-react";
import { RoleSwitcher } from "./role-switcher";

const NAV_ITEMS = [
  { href: "/ss",       label: "Requests",  icon: CalendarCheck,   roles: ["ss"] },
  { href: "/pm",       label: "Inbox",     icon: LayoutDashboard, roles: ["pm"] },
  { href: "/resource", label: "Resources", icon: Users,            roles: ["pm", "admin"] },
  { href: "/admin",    label: "Overview",  icon: ClipboardList,   roles: ["admin"] },
  { href: "/history",  label: "History",   icon: History,          roles: ["pm", "admin", "ss"] },
];

const ROLE_COLOR: Record<string, string> = {
  admin: "text-purple-600",
  pm:    "text-teal-600",
  ss:    "text-indigo-600",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { currentUserId, getUserById, getUnreadCount } = useStore();
  const user = getUserById(currentUserId);
  const pathname = usePathname();
  const unread = user ? getUnreadCount(user.id) : 0;

  const visibleNav = NAV_ITEMS.filter((n) => !user || n.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-[#f0f2f5]">
      {/* Top header */}
      <header className="fixed top-0 left-0 right-0 z-30 h-14 bg-white border-b border-slate-200/80 flex items-center px-4 gap-3">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center">
            <CalendarCheck className="h-4 w-4 text-white" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-bold text-slate-900 leading-none">Alignment</p>
            <p className="text-[10px] text-slate-400 leading-none mt-0.5">Beyond Alliance</p>
          </div>
        </Link>

        <div className="flex-1" />

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  active ? "bg-indigo-50 text-indigo-700" : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Bell className={cn("h-5 w-5", ROLE_COLOR[user.role] ?? "text-slate-500")} />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unread}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
              <span className={cn("text-xs font-bold", ROLE_COLOR[user.role] ?? "text-slate-600")}>
                {user.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="pt-14 pb-16 md:pb-0 min-h-screen">
        {children}
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200/80 flex">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex-1 flex flex-col items-center justify-center py-2 gap-1 min-h-[56px] transition-colors",
                active ? "text-indigo-600" : "text-slate-400"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "stroke-[2.5px]")} />
              <span className={cn("text-[10px] font-semibold", active ? "text-indigo-600" : "text-slate-400")}>
                {item.label}
              </span>
              {active && (
                <span className="absolute bottom-0 h-0.5 w-8 bg-indigo-600 rounded-t-full" />
              )}
            </Link>
          );
        })}
      </nav>

      <RoleSwitcher />
    </div>
  );
}
