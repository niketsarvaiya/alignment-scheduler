"use client";
import { useState } from "react";
import { useStore } from "@/store";
import { MOCK_USERS } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

const ROLE_DOT: Record<string, string> = {
  admin: "bg-purple-500",
  pm:    "bg-teal-500",
  ss:    "bg-indigo-500",
};
const ROLE_LABEL: Record<string, string> = { admin: "Admin", pm: "PM", ss: "SS" };

export function RoleSwitcher() {
  const { currentUserId, setCurrentUser } = useStore();
  const current = MOCK_USERS.find((u) => u.id === currentUserId);
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-20 right-3 z-50 md:bottom-4">
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full right-0 mb-2 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 min-w-[180px] z-50">
            <p className="text-[10px] font-semibold text-slate-400 px-3 py-1">Switch role</p>
            {MOCK_USERS.slice(0, 6).map((u) => (
              <button
                key={u.id}
                onClick={() => { setCurrentUser(u.id); setOpen(false); }}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors",
                  currentUserId === u.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-700 hover:bg-slate-50"
                )}
              >
                <span className={cn("w-2 h-2 rounded-full shrink-0", ROLE_DOT[u.role] ?? "bg-slate-300")} />
                <span className="flex-1 text-left font-medium">{u.name}</span>
                <span className={cn(
                  "text-[10px] font-semibold px-1.5 py-0.5 rounded-md",
                  currentUserId === u.id ? "bg-white/20" : "bg-slate-100 text-slate-500"
                )}>
                  {ROLE_LABEL[u.role] ?? u.role}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 bg-slate-800 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-full shadow-lg"
      >
        <span className={cn("w-1.5 h-1.5 rounded-full", ROLE_DOT[current?.role ?? ""] ?? "bg-slate-400")} />
        DEMO
        <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} />
      </button>
    </div>
  );
}
