import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Urgency, RequestStatus, AlignmentStatus, AvailabilityStatus, ResourceType } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function todayISO() {
  return new Date().toISOString().split("T")[0];
}

export function tomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
}

export const URGENCY_CONFIG: Record<Urgency, { label: string; color: string; bg: string }> = {
  Normal:    { label: "Normal",    color: "text-slate-600",  bg: "bg-slate-100" },
  Important: { label: "Important", color: "text-amber-700",  bg: "bg-amber-100" },
  Critical:  { label: "Critical",  color: "text-red-700",    bg: "bg-red-100" },
};

export const REQUEST_STATUS_CONFIG: Record<RequestStatus, { color: string; bg: string; dot: string }> = {
  Draft:         { color: "text-slate-500",  bg: "bg-slate-100",  dot: "bg-slate-400" },
  Submitted:     { color: "text-blue-700",   bg: "bg-blue-100",   dot: "bg-blue-500" },
  "Under Review":{ color: "text-violet-700", bg: "bg-violet-100", dot: "bg-violet-500" },
  Approved:      { color: "text-emerald-700",bg: "bg-emerald-100",dot: "bg-emerald-500" },
  Modified:      { color: "text-amber-700",  bg: "bg-amber-100",  dot: "bg-amber-500" },
  Rejected:      { color: "text-red-700",    bg: "bg-red-100",    dot: "bg-red-500" },
  Published:     { color: "text-teal-700",   bg: "bg-teal-100",   dot: "bg-teal-500" },
  Cancelled:     { color: "text-slate-400",  bg: "bg-slate-100",  dot: "bg-slate-300" },
};

export const ALIGNMENT_STATUS_CONFIG: Record<AlignmentStatus, { color: string; bg: string }> = {
  Planned:     { color: "text-blue-700",    bg: "bg-blue-100" },
  Published:   { color: "text-teal-700",    bg: "bg-teal-100" },
  "In Progress":{ color: "text-amber-700",  bg: "bg-amber-100" },
  Completed:   { color: "text-emerald-700", bg: "bg-emerald-100" },
  Cancelled:   { color: "text-slate-400",   bg: "bg-slate-100" },
};

export const AVAILABILITY_CONFIG: Record<AvailabilityStatus, { color: string; bg: string; dot: string }> = {
  Free:               { color: "text-emerald-700", bg: "bg-emerald-50",  dot: "bg-emerald-500" },
  Assigned:           { color: "text-blue-700",    bg: "bg-blue-50",     dot: "bg-blue-500" },
  "Half Day Available":{ color: "text-amber-700",  bg: "bg-amber-50",    dot: "bg-amber-400" },
  Leave:              { color: "text-slate-500",   bg: "bg-slate-100",   dot: "bg-slate-400" },
  "Not Available":    { color: "text-red-600",     bg: "bg-red-50",      dot: "bg-red-500" },
};

export const RESOURCE_TYPE_CONFIG: Record<ResourceType, { icon: string; color: string }> = {
  Technician: { icon: "⚙️", color: "text-orange-600" },
  Installer:  { icon: "🔧", color: "text-blue-600" },
  Programmer: { icon: "💻", color: "text-violet-600" },
  QCT:        { icon: "✅", color: "text-teal-600" },
};
