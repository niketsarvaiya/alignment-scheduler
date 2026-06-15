"use client";
import { useState } from "react";
import { useStore } from "@/store";
import { AppShell } from "@/components/shared/app-shell";
import { Card, CardSection } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, StatusDot } from "@/components/ui/badge";
import {
  cn, todayISO, AVAILABILITY_CONFIG, RESOURCE_TYPE_CONFIG,
} from "@/lib/utils";
import type { ResourceType, AvailabilityStatus, AssignedResource } from "@/lib/types";
import { toast } from "sonner";
import { UserCheck, Plus, X } from "lucide-react";

export default function ResourcePage() {
  const {
    resources, alignments, getSiteById, updateResourceAvailability,
    assignResourceToAlignment, currentUserId, getUserById,
  } = useStore();

  const user = getUserById(currentUserId);
  const [filterType, setFilterType] = useState<ResourceType | "All">("All");
  const [assigningTo, setAssigningTo] = useState<string | null>(null); // alignmentId
  const [assigningRole, setAssigningRole] = useState<ResourceType>("Technician");
  const [assigningSlot, setAssigningSlot] = useState("Full Day");

  const todayAlignments = alignments.filter(
    (a) => a.date === todayISO() && a.status !== "Published"
  );

  const filtered = resources.filter((r) =>
    r.isActive && (filterType === "All" || r.resourceType === filterType)
  );

  const TYPES: (ResourceType | "All")[] = ["All", "Technician", "Installer", "Programmer", "QCT"];

  function handleAssign(alignmentId: string, resourceId: string) {
    const assignment: AssignedResource = {
      resourceId,
      timeSlot: assigningSlot,
      role: assigningRole,
    };
    assignResourceToAlignment(alignmentId, assignment);
    updateResourceAvailability(
      resourceId,
      "Assigned",
      alignments.find((a) => a.id === alignmentId)?.siteId,
      assigningSlot
    );
    toast.success("Resource assigned!");
    setAssigningTo(null);
  }

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Resource Availability</h1>
          <p className="text-sm text-slate-500">Today — assign people to alignments</p>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={cn(
                "shrink-0 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors",
                filterType === t
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "border-slate-200 text-slate-600 hover:border-slate-300"
              )}
            >
              {t !== "All" && RESOURCE_TYPE_CONFIG[t].icon + " "}
              {t}
            </button>
          ))}
        </div>

        {/* Resource cards */}
        <div className="space-y-2">
          {filtered.map((res) => {
            const avCfg = AVAILABILITY_CONFIG[res.availability];
            const rCfg = RESOURCE_TYPE_CONFIG[res.resourceType];
            const currentSite = res.currentSiteId ? getSiteById(res.currentSiteId) : null;
            const isFree = res.availability === "Free" || res.availability === "Half Day Available";

            return (
              <Card key={res.id}>
                <CardSection className="py-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-lg shrink-0">
                      {rCfg.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="font-semibold text-slate-900 text-sm">{res.name}</p>
                        <Badge className={cn(avCfg.bg, avCfg.color, "text-xs")}>
                          <StatusDot className={avCfg.dot} />
                          {res.availability}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">{res.resourceType}</p>
                      {currentSite && (
                        <p className="text-xs text-slate-500 mt-0.5">
                          📍 {currentSite.name}
                          {res.currentTimeSlot && ` · ${res.currentTimeSlot}`}
                        </p>
                      )}
                      {res.skills.length > 0 && (
                        <div className="flex gap-1 mt-1.5 flex-wrap">
                          {res.skills.map((sk) => (
                            <span key={sk} className="text-[11px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md">
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {isFree && todayAlignments.length > 0 && (
                      <button
                        onClick={() => {
                          setAssigningTo(todayAlignments[0].id);
                          setAssigningRole(res.resourceType);
                        }}
                        className="shrink-0 w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 hover:bg-indigo-100 transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </CardSection>
              </Card>
            );
          })}
        </div>

        {/* Assign modal */}
        {assigningTo && (
          <div className="fixed inset-0 z-50 flex items-end justify-center p-4 bg-black/30">
            <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">Assign to Alignment</h3>
                <button onClick={() => setAssigningTo(null)}>
                  <X className="h-5 w-5 text-slate-400" />
                </button>
              </div>

              {/* Alignment selector */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Select Site</p>
                <div className="space-y-1.5">
                  {todayAlignments.map((al) => {
                    const site = getSiteById(al.siteId);
                    return (
                      <button
                        key={al.id}
                        onClick={() => setAssigningTo(al.id)}
                        className={cn(
                          "w-full text-left px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors",
                          assigningTo === al.id
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 hover:border-slate-300"
                        )}
                      >
                        {site?.name}
                        <span className="ml-2 text-xs text-slate-400 font-normal">{al.workDescription.slice(0, 30)}…</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time slot */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Time Slot</p>
                <div className="flex gap-2">
                  {["Full Day", "Morning", "Afternoon", "Custom"].map((slot) => (
                    <button
                      key={slot}
                      onClick={() => setAssigningSlot(slot)}
                      className={cn(
                        "flex-1 py-2 rounded-xl border text-xs font-medium transition-colors",
                        assigningSlot === slot
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 text-slate-600"
                      )}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pick resource */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Choose Person</p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {resources
                    .filter((r) => r.isActive && (r.availability === "Free" || r.availability === "Half Day Available"))
                    .map((res) => {
                      const rCfg = RESOURCE_TYPE_CONFIG[res.resourceType];
                      return (
                        <button
                          key={res.id}
                          onClick={() => handleAssign(assigningTo, res.id)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 transition-colors text-left"
                        >
                          <span>{rCfg.icon}</span>
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-slate-800">{res.name}</p>
                            <p className="text-xs text-slate-500">{res.resourceType}</p>
                          </div>
                          <UserCheck className="h-4 w-4 text-indigo-400" />
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="h-24" />
      </div>
    </AppShell>
  );
}
