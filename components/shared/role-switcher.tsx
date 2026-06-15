"use client";
import { useStore } from "@/store";
import { MOCK_USERS } from "@/lib/mock-data";

export function RoleSwitcher() {
  const { currentUserId, setCurrentUser } = useStore();
  const current = MOCK_USERS.find((u) => u.id === currentUserId);

  const ROLE_COLORS: Record<string, string> = {
    admin:    "bg-purple-600",
    pm:       "bg-teal-600",
    ss:       "bg-indigo-600",
    resource: "bg-orange-500",
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-3 min-w-[200px]">
        <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider mb-2 px-1">Demo — Switch Role</p>
        <div className="space-y-1">
          {MOCK_USERS.slice(0, 6).map((u) => (
            <button
              key={u.id}
              onClick={() => setCurrentUser(u.id)}
              className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl text-sm transition-colors ${
                currentUserId === u.id
                  ? "bg-slate-900 text-white"
                  : "hover:bg-slate-50 text-slate-700"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${ROLE_COLORS[u.role] ?? "bg-slate-400"}`} />
              <span className="flex-1 text-left font-medium truncate">{u.name}</span>
              <span className="text-[10px] uppercase tracking-wide opacity-60">{u.role}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
