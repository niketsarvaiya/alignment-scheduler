"use client";
import { useState } from "react";
import { useStore } from "@/store";
import { AppShell } from "@/components/shared/app-shell";
import { Card, CardSection } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, StatusDot } from "@/components/ui/badge";
import {
  cn, formatDate, todayISO, URGENCY_CONFIG, REQUEST_STATUS_CONFIG,
  RESOURCE_TYPE_CONFIG,
} from "@/lib/utils";
import type { RequestStatus, ResourceType } from "@/lib/types";
import { toast } from "sonner";
import {
  CheckCircle2, XCircle, Edit3, ChevronDown, ChevronUp,
  AlertTriangle, CalendarCheck, Copy, Send, Lock,
  UserPlus, ChevronRight,
} from "lucide-react";

const START_TIMES = ["7 AM", "8 AM", "9 AM", "10 AM", "11 AM", "12 PM", "1 PM", "2 PM"];
const END_TIMES   = ["10 AM", "11 AM", "12 PM", "1 PM", "2 PM", "3 PM", "4 PM", "5 PM", "6 PM", "7 PM"];

export default function PMPage() {
  const {
    currentUserId, getUserById, getRequestsForPM, getSiteById, resources,
    updateRequestStatus, createAlignment, alignments, publishAlignment,
    getYesterdayAlignmentForSite, getResourceById,
    assignResourceToAlignment, updateResourceAvailability,
  } = useStore();

  const user = getUserById(currentUserId);
  const myRequests = user ? getRequestsForPM(user.id) : [];

  const [expandedReq, setExpandedReq] = useState<string | null>(null);
  const [modifyingReq, setModifyingReq] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"requests" | "plan">("requests");

  // Per-request modify state
  const [modifyData, setModifyData] = useState<Record<string, {
    resourceType: ResourceType;
    quantity: number;
    startTime: string;
    endTime: string;
    remarks: string;
  }>>({});

  // Per-request reject remarks
  const [rejectRemarks, setRejectRemarks] = useState<Record<string, string>>({});

  // Assign panel
  const [assigningAlignmentId, setAssigningAlignmentId] = useState<string | null>(null);
  const [assignSlot, setAssignSlot] = useState("Full Day");

  const todayAlignments = alignments.filter(
    (a) => a.date === todayISO() && (user ? a.pmId === user.id : true)
  );

  const pendingRequests = myRequests.filter(
    (r) => r.status === "Submitted" || r.status === "Under Review"
  );

  const URGENCY_ORDER: Record<string, number> = { Critical: 0, Important: 1, Normal: 2 };
  const sorted = [...pendingRequests].sort(
    (a, b) => URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency]
  );

  function getOrInitModify(reqId: string, req: typeof myRequests[0]) {
    if (!modifyData[reqId]) {
      setModifyData((d) => ({
        ...d,
        [reqId]: {
          resourceType: req.resourceType,
          quantity: req.quantity,
          startTime: "9 AM",
          endTime: "6 PM",
          remarks: "",
        },
      }));
    }
    return modifyData[reqId] ?? {
      resourceType: req.resourceType,
      quantity: req.quantity,
      startTime: "9 AM",
      endTime: "6 PM",
      remarks: "",
    };
  }

  function handleApprove(reqId: string, siteId: string) {
    updateRequestStatus(reqId, "Approved");
    const req = myRequests.find((r) => r.id === reqId);
    if (!req || !user) return;
    const existing = alignments.find((a) => a.date === req.dateRequired && a.siteId === siteId);
    if (!existing) {
      createAlignment({
        date: req.dateRequired,
        siteId,
        ssId: req.ssId,
        pmId: user.id,
        assignedResources: [],
        workDescription: req.workDescription,
        requestId: reqId,
      });
    }
    toast.success("Approved — alignment draft created");
    setExpandedReq(null);
  }

  function handleModifyAndApprove(reqId: string, siteId: string) {
    const req = myRequests.find((r) => r.id === reqId);
    if (!req || !user) return;
    const md = modifyData[reqId];
    if (!md) return;
    const newSlot = `${md.startTime} – ${md.endTime}`;
    updateRequestStatus(reqId, "Modified", md.remarks);
    const existing = alignments.find((a) => a.date === req.dateRequired && a.siteId === siteId);
    if (!existing) {
      createAlignment({
        date: req.dateRequired,
        siteId,
        ssId: req.ssId,
        pmId: user.id,
        assignedResources: [],
        workDescription: req.workDescription,
        requestId: reqId,
      });
    }
    toast.success("Modified & approved — SS notified");
    setModifyingReq(null);
    setExpandedReq(null);
  }

  function handleReject(reqId: string) {
    updateRequestStatus(reqId, "Rejected", rejectRemarks[reqId] ?? "");
    toast.error("Request rejected");
    setExpandedReq(null);
  }

  function handlePublish(alignmentId: string) {
    publishAlignment(alignmentId);
    toast.success("Alignment published!");
  }

  function handleAssignResource(alignmentId: string, resourceId: string) {
    const al = alignments.find((a) => a.id === alignmentId);
    if (!al) return;
    const res = resources.find((r) => r.id === resourceId);
    if (!res) return;
    assignResourceToAlignment(alignmentId, {
      resourceId,
      timeSlot: assignSlot,
      role: res.resourceType,
    });
    updateResourceAvailability(resourceId, "Assigned", al.siteId, assignSlot);
    toast.success(`${res.name} assigned`);
    setAssigningAlignmentId(null);
  }

  function copyForWhatsApp() {
    const lines: string[] = [`*Alignment Plan — ${formatDate(new Date().toISOString())}*\n`];
    todayAlignments.forEach((al) => {
      const site = getSiteById(al.siteId);
      const ss = getUserById(al.ssId);
      lines.push(`*Site: ${site?.name}*`);
      lines.push(`SS: ${ss?.name}`);
      al.assignedResources.forEach((ar) => {
        const res = getResourceById(ar.resourceId);
        lines.push(`${ar.role}: ${res?.name ?? "—"} — ${ar.timeSlot}`);
      });
      lines.push(`Work: ${al.workDescription}`);
      lines.push("");
    });
    navigator.clipboard.writeText(lines.join("\n"));
    toast.success("Copied for WhatsApp!");
  }

  if (!user) return null;

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-4">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">PM Dashboard</h1>
            <p className="text-sm text-slate-500">{formatDate(new Date().toISOString())} · {user.name}</p>
          </div>
          {pendingRequests.length > 0 && (
            <Badge className="bg-amber-100 text-amber-700 text-sm px-3 py-1.5">
              {pendingRequests.length} pending
            </Badge>
          )}
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-100 rounded-xl p-1 gap-1">
          {(["requests", "plan"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex-1 py-2 text-sm font-medium rounded-lg transition-colors",
                activeTab === tab ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              )}
            >
              {tab === "requests"
                ? `Requests (${pendingRequests.length})`
                : `Today's Plan (${todayAlignments.length})`}
            </button>
          ))}
        </div>

        {/* ─────────── REQUESTS TAB ─────────── */}
        {activeTab === "requests" && (
          <div className="space-y-4">

            {/* Live alignment context strip — always visible while reviewing */}
            {todayAlignments.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2 px-0.5">
                  Today's Alignment — Current State
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {todayAlignments.map((al) => {
                    const site = getSiteById(al.siteId);
                    const isPublished = al.status === "Published";
                    return (
                      <div
                        key={al.id}
                        className={cn(
                          "shrink-0 rounded-2xl border p-3 min-w-[180px] max-w-[220px]",
                          isPublished ? "bg-emerald-50 border-emerald-200" : "bg-white border-slate-200"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-xs font-bold text-slate-800 truncate">{site?.name}</p>
                          {isPublished && (
                            <Lock className="h-3 w-3 text-emerald-500 shrink-0 ml-1" />
                          )}
                        </div>
                        {al.assignedResources.length > 0 ? (
                          al.assignedResources.map((ar, i) => {
                            const res = getResourceById(ar.resourceId);
                            return (
                              <p key={i} className="text-xs text-slate-600 truncate">
                                {RESOURCE_TYPE_CONFIG[ar.role].icon} {res?.name} · {ar.timeSlot}
                              </p>
                            );
                          })
                        ) : (
                          <p className="text-xs text-amber-600">Pending assignment</p>
                        )}
                      </div>
                    );
                  })}
                  <button
                    onClick={() => setActiveTab("plan")}
                    className="shrink-0 rounded-2xl border border-dashed border-slate-300 p-3 min-w-[100px] flex flex-col items-center justify-center gap-1 text-slate-400 hover:bg-slate-50 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                    <span className="text-xs font-medium">Full Plan</span>
                  </button>
                </div>
              </div>
            )}

            {/* Pending requests */}
            {sorted.length === 0 ? (
              <Card>
                <CardSection className="text-center py-10">
                  <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">All requests reviewed!</p>
                </CardSection>
              </Card>
            ) : (
              sorted.map((req) => {
                const site = getSiteById(req.siteId);
                const ss = getUserById(req.ssId);
                const yCfg = URGENCY_CONFIG[req.urgency];
                const rCfg = RESOURCE_TYPE_CONFIG[req.resourceType];
                const yesterdayAl = getYesterdayAlignmentForSite(req.siteId);
                const isExpanded = expandedReq === req.id;
                const isModifying = modifyingReq === req.id;
                const md = isModifying ? getOrInitModify(req.id, req) : null;

                return (
                  <Card key={req.id} className={cn(
                    req.urgency === "Critical" && "ring-2 ring-red-400 ring-offset-1",
                    req.urgency === "Important" && "ring-1 ring-amber-300"
                  )}>
                    <CardSection className="pb-2">
                      {/* Header row */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <Badge className={cn(yCfg.bg, yCfg.color, "font-semibold")}>
                              {req.urgency === "Critical" && <AlertTriangle className="h-3 w-3" />}
                              {req.urgency}
                            </Badge>
                            <span>{rCfg.icon}</span>
                            <span className="font-semibold text-slate-900 text-sm">{req.resourceType} ×{req.quantity}</span>
                          </div>
                          <p className="font-semibold text-slate-800">{site?.name}</p>
                          <p className="text-xs text-slate-500">
                            SS: {ss?.name} · {req.customTimeSlot ?? req.timeRequirement}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setExpandedReq(isExpanded ? null : req.id);
                            if (isModifying) setModifyingReq(null);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 shrink-0"
                        >
                          {isExpanded
                            ? <ChevronUp className="h-4 w-4 text-slate-400" />
                            : <ChevronDown className="h-4 w-4 text-slate-400" />}
                        </button>
                      </div>

                      {/* Work description */}
                      <p className="text-sm text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                        {req.workDescription}
                      </p>

                      {/* Expanded details */}
                      {isExpanded && !isModifying && (
                        <div className="mt-3 space-y-3">
                          {yesterdayAl && (
                            <div className="bg-blue-50 rounded-xl p-3">
                              <p className="text-xs font-semibold text-blue-600 mb-1.5">Yesterday at this site</p>
                              {yesterdayAl.assignedResources.map((ar, i) => {
                                const res = getResourceById(ar.resourceId);
                                return (
                                  <p key={i} className="text-xs text-blue-800">
                                    {RESOURCE_TYPE_CONFIG[ar.role].icon} {res?.name} · {ar.timeSlot}
                                  </p>
                                );
                              })}
                            </div>
                          )}
                          {req.notes && (
                            <p className="text-xs text-slate-500 italic">Note: {req.notes}</p>
                          )}
                          <input
                            type="text"
                            placeholder="Rejection reason (required if rejecting)…"
                            value={rejectRemarks[req.id] ?? ""}
                            onChange={(e) => setRejectRemarks((r) => ({ ...r, [req.id]: e.target.value }))}
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                          />
                        </div>
                      )}

                      {/* ── MODIFY PANEL ── */}
                      {isExpanded && isModifying && md && (
                        <div className="mt-3 space-y-4 pt-3 border-t border-slate-100">
                          <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">
                            Suggest Changes
                          </p>

                          {/* Resource type */}
                          <div>
                            <p className="text-xs font-medium text-slate-500 mb-1.5">Resource Type</p>
                            <div className="grid grid-cols-2 gap-2">
                              {(["Technician", "Installer", "Programmer", "QCT"] as ResourceType[]).map((rt) => (
                                <button
                                  key={rt}
                                  type="button"
                                  onClick={() => setModifyData((d) => ({ ...d, [req.id]: { ...d[req.id], resourceType: rt } }))}
                                  className={cn(
                                    "py-2.5 rounded-xl border text-sm font-medium transition-colors flex items-center gap-2 px-3",
                                    md.resourceType === rt
                                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                      : "border-slate-200 text-slate-700"
                                  )}
                                >
                                  <span>{RESOURCE_TYPE_CONFIG[rt].icon}</span>{rt}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Quantity */}
                          <div>
                            <p className="text-xs font-medium text-slate-500 mb-1.5">Quantity</p>
                            <div className="flex gap-2">
                              {[1, 2, 3, 4].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() => setModifyData((d) => ({ ...d, [req.id]: { ...d[req.id], quantity: n } }))}
                                  className={cn(
                                    "flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-colors",
                                    md.quantity === n
                                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                      : "border-slate-200 text-slate-700"
                                  )}
                                >
                                  {n}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Time */}
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <p className="text-xs font-medium text-slate-500">Time Slot</p>
                              <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                                {md.startTime} – {md.endTime}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mb-1">Start</p>
                            <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2">
                              {START_TIMES.map((t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => setModifyData((d) => ({ ...d, [req.id]: { ...d[req.id], startTime: t } }))}
                                  className={cn(
                                    "shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors",
                                    md.startTime === t
                                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                      : "border-slate-200 text-slate-700"
                                  )}
                                >
                                  {t}
                                </button>
                              ))}
                            </div>
                            <p className="text-[11px] text-slate-400 mb-1">End</p>
                            <div className="flex gap-1.5 overflow-x-auto pb-1">
                              {END_TIMES.map((t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => setModifyData((d) => ({ ...d, [req.id]: { ...d[req.id], endTime: t } }))}
                                  className={cn(
                                    "shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors",
                                    md.endTime === t
                                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                      : "border-slate-200 text-slate-700"
                                  )}
                                >
                                  {t}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* PM remarks */}
                          <input
                            type="text"
                            placeholder="Reason for change (shown to SS)…"
                            value={md.remarks}
                            onChange={(e) =>
                              setModifyData((d) => ({ ...d, [req.id]: { ...d[req.id], remarks: e.target.value } }))
                            }
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                          />

                          <div className="flex gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              className="flex-1"
                              onClick={() => handleModifyAndApprove(req.id, req.siteId)}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Confirm Changes & Approve
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setModifyingReq(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardSection>

                    {/* Action bar */}
                    {!isModifying && (
                      <div className="border-t border-slate-100 p-3 flex gap-2">
                        <Button
                          variant="success"
                          size="sm"
                          className="flex-1"
                          onClick={() => handleApprove(req.id, req.siteId)}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            setExpandedReq(req.id);
                            setModifyingReq(req.id);
                            getOrInitModify(req.id, req);
                          }}
                        >
                          <Edit3 className="h-4 w-4" />
                          Modify
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            if (!rejectRemarks[req.id]) {
                              setExpandedReq(req.id);
                              toast.warning("Add a rejection reason first");
                              return;
                            }
                            handleReject(req.id);
                          }}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </Card>
                );
              })
            )}

            {/* Reviewed requests mini list */}
            {myRequests.filter((r) => r.status !== "Submitted" && r.status !== "Under Review").length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2 px-0.5">Reviewed</p>
                <div className="space-y-1.5">
                  {myRequests
                    .filter((r) => r.status !== "Submitted" && r.status !== "Under Review")
                    .map((req) => {
                      const site = getSiteById(req.siteId);
                      const sCfg = REQUEST_STATUS_CONFIG[req.status];
                      const rCfg = RESOURCE_TYPE_CONFIG[req.resourceType];
                      return (
                        <div key={req.id} className="flex items-center gap-3 px-3 py-2.5 bg-white rounded-xl border border-slate-100">
                          <span>{rCfg.icon}</span>
                          <span className="flex-1 text-sm font-medium text-slate-700 truncate">{site?.name}</span>
                          <span className="text-xs text-slate-400 truncate max-w-[100px]">{req.customTimeSlot ?? req.timeRequirement}</span>
                          <Badge className={cn(sCfg.bg, sCfg.color, "text-xs shrink-0")}>
                            <StatusDot className={sCfg.dot} />
                            {req.status}
                          </Badge>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─────────── TODAY'S PLAN TAB ─────────── */}
        {activeTab === "plan" && (
          <div className="space-y-4">
            {todayAlignments.length === 0 ? (
              <Card>
                <CardSection className="text-center py-10">
                  <CalendarCheck className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">No alignments yet. Approve requests to build the plan.</p>
                </CardSection>
              </Card>
            ) : (
              <>
                {todayAlignments.map((al) => {
                  const site = getSiteById(al.siteId);
                  const ss = getUserById(al.ssId);
                  const isPublished = al.status === "Published";
                  const freeResources = resources.filter(
                    (r) => r.isActive && (r.availability === "Free" || r.availability === "Half Day Available")
                  );

                  return (
                    <Card key={al.id} className={cn(isPublished && "ring-1 ring-emerald-300")}>
                      <CardSection>
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-bold text-slate-900">{site?.name}</p>
                            <p className="text-xs text-slate-500">SS: {ss?.name}</p>
                          </div>
                          {isPublished
                            ? <Badge className="bg-emerald-100 text-emerald-700"><Lock className="h-3 w-3" />Published</Badge>
                            : <Badge className="bg-amber-100 text-amber-700">Draft</Badge>
                          }
                        </div>

                        {/* Assigned resources */}
                        {al.assignedResources.length > 0 && (
                          <div className="space-y-2 mb-3">
                            {al.assignedResources.map((ar, i) => {
                              const res = getResourceById(ar.resourceId);
                              const rCfg = RESOURCE_TYPE_CONFIG[ar.role];
                              return (
                                <div key={i} className="flex items-center gap-3 bg-slate-50 rounded-xl px-3 py-2.5">
                                  <span className="text-lg">{rCfg.icon}</span>
                                  <div className="flex-1">
                                    <p className="text-sm font-semibold text-slate-800">{res?.name ?? "—"}</p>
                                    <p className="text-xs text-slate-500">{ar.role} · {ar.timeSlot}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <p className="text-xs text-slate-500 italic mb-3">{al.workDescription}</p>

                        {/* Add resource button */}
                        {!isPublished && (
                          <button
                            onClick={() => {
                              setAssigningAlignmentId(al.id);
                              setAssignSlot("Full Day");
                            }}
                            className="w-full flex items-center justify-center gap-2 py-2.5 border border-dashed border-slate-300 rounded-xl text-sm text-slate-500 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          >
                            <UserPlus className="h-4 w-4" />
                            Add Person
                          </button>
                        )}

                        {/* Inline assign panel */}
                        {assigningAlignmentId === al.id && (
                          <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
                            <p className="text-xs font-semibold text-slate-600">Select Person</p>

                            {/* Time slot */}
                            <div className="flex gap-1.5 overflow-x-auto pb-1">
                              {["Full Day", "Morning", "Afternoon", "Custom"].map((slot) => (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => setAssignSlot(slot)}
                                  className={cn(
                                    "shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors",
                                    assignSlot === slot
                                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                      : "border-slate-200 text-slate-600"
                                  )}
                                >
                                  {slot}
                                </button>
                              ))}
                            </div>

                            {/* Free resources list */}
                            <div className="space-y-1.5 max-h-52 overflow-y-auto">
                              {freeResources.length === 0 ? (
                                <p className="text-xs text-slate-400 text-center py-3">No free resources available</p>
                              ) : (
                                freeResources.map((res) => {
                                  const rCfg = RESOURCE_TYPE_CONFIG[res.resourceType];
                                  return (
                                    <button
                                      key={res.id}
                                      onClick={() => handleAssignResource(al.id, res.id)}
                                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 transition-colors text-left"
                                    >
                                      <span className="text-lg">{rCfg.icon}</span>
                                      <div className="flex-1">
                                        <p className="text-sm font-semibold text-slate-800">{res.name}</p>
                                        <p className="text-xs text-slate-500">{res.resourceType} · {res.availability}</p>
                                      </div>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                            <button
                              onClick={() => setAssigningAlignmentId(null)}
                              className="text-xs text-slate-400 hover:text-slate-600 w-full text-center pt-1"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </CardSection>

                      {!isPublished && (
                        <div className="border-t border-slate-100 p-3">
                          <Button
                            variant="success"
                            size="sm"
                            className="w-full"
                            onClick={() => handlePublish(al.id)}
                            disabled={al.assignedResources.length === 0}
                          >
                            <Send className="h-4 w-4" />
                            Publish & Notify
                          </Button>
                        </div>
                      )}
                    </Card>
                  );
                })}

                <Button variant="secondary" className="w-full" onClick={copyForWhatsApp}>
                  <Copy className="h-4 w-4" />
                  Copy Plan for WhatsApp
                </Button>
              </>
            )}
          </div>
        )}

        <div className="h-24" />
      </div>
    </AppShell>
  );
}
