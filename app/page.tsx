"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/store";

export default function Root() {
  const { currentUserId, getUserById } = useStore();
  const router = useRouter();
  const user = getUserById(currentUserId);

  useEffect(() => {
    if (!user) { router.replace("/ss"); return; }
    if (user.role === "admin") router.replace("/admin");
    else if (user.role === "pm") router.replace("/pm");
    else router.replace("/ss");
  }, [user, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-slate-400 text-sm">Loading…</div>
    </div>
  );
}
