"use client";
import { useState } from "react";
import { useStore } from "@/store";
import { AppShell } from "@/components/shared/app-shell";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Badge, StatusDot } from "@/components/ui/badge";
import {
  cn, formatDate, todayISO, URGENCY_CONFIG, REQUEST_STATUS_CONFIG,
  RESOURCE_TYPE_CONFIG,
} from "@/lib/utils";
import type { ResourceType } from "@/lib/types";
import { toast } from "sonner";
import {
  CheckCircle2, XCircle, Edit3, AlertTriangle, Send, Lock,
  Copy, UserPlus, ChevronDown, ChevronUp, X,
} from "lucide-react";

const START_TIMES = ["7 AM","8 AM","9 AM","10 AM","11 AM","12 PM","1 PM","2 PM"];
const END_TIMES   = ["10 AM","11 AM","12 PM","1 PM","2 PM","3 PM","4 PM","5 PM","6 PM","7 PM"];

export default function PMPage() {
  const {
    currentUserId, getUserById, getRequestsForPM, getSiteById, resources,
    updateRequestStatus, createAlignment, alignments, publishAlignment,
    getYesterdayAlignmentForSite, getResourceById,
    assignResourceToAlignment, updateResourceAvailability,
  } = useStore();

  const user = getUserById(currentUserId);
  const myRequests = user ? getRequestsForPM(user.id) : [];

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modifyingId, setModifyingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"requests" | "plan">("requests");
  const [rejectRemarks, setRejectRemarks] = useState<Record<string, string>>({});
  const [modifyData, setModifyData] = useState<Record<string, {
    resourceType: ResourceType; quantity: number; startTime: string; endTime: string; remarks: string;
  }>>({});

  // Assign panel (plan tab)
  const [assigningAlId, setAssigningAlId] = useState<string | null>(null);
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

  function initModify(reqId: string) {
    const req = myRequests.find((r) => r.id === reqId);
    if (!req) return;
    if (!modifyData[reqId]) {
      setModifyData((d) => ({
        ...d,
        [reqId]: {
          resourceType: req.resourceType, quantity: req.quantity,
          startTime: "9 AM", endTime: "6 PM", remarks: "",
        },
      }));
    }
  }

  function md(reqId: string) {
    return modifyData[reqId] ?? { resourceType: "Technician", quantity: 1, startTime: "9 AM", endTime: "6 PM", remarks: "" };
  }

  function handleApprove(reqId: string, siteId: string) {
    const req = myRequests.find((r) => r.id === reqId);
    if (!req || !user) return;
    updateRequestStatus(reqId, "Approved");
    if (!alignments.find((a) => a.date === req.dateRequired && a.siteId === siteId)) {
      createAlignment({ date: req.dateRequired, siteId, ssId: req.ssId, pmId: user.id, assignedResources: [], workDescription: req.workDescription, requestId: reqId });
    }
    toast.success("Approved");
    setExpandedId(null);
  }

  function handleModifyApprove(reqId: string, siteId: string) {
    const req = myRequests.find((r) => r.id === reqId);
    if (!req || !user) return;
    const m = md(reqId);
    updateRequestStatus(reqId, "Modified", m.remarks);
    if (!alignments.find((a) => a.date === req.dateRequired && a.siteId === siteId)) {
      createAlignment({ date: req.dateRequired, siteId, ssId: req.ssId, pmId: user.id, assignedResources: [], workDescription: req.workDescription, requestId: reqId });
    }
    toast.success("Modified & approved");
    setModifyingId(null);
    setExpandedId(null);
  }

  function handleReject(reqId: string) {
    if (!rejectRemarks[reqId]?.trim()) {
      toast.warning("Add a reason before rejecting");
      setExpandedId(reqId);
      return;
    }
    updateRequestStatus(reqId, "Rejected", rejectRemarks[reqId]);
    toast.error("Rejected");
    setExpandedId(null);
  }

  function handleAssign(alId: string, resourceId: string) {
    const al = alignments.find((a) => a.id === alId);
    const res = resources.find((r) => r.id === resourceId);
    if (!al || !res) return;
    assignResourceToAlignment(alId, { resourceId, timeSlot: assignSlot, role: res.resourceType });
    updateResourceAvailability(resourceId, "Assigned", al.siteId, assignSlot);
    toast.success(`${res.name} assigned`);
    setAssigningAlId(null);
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
      <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">PM Inbox</h1>
            <p className="text-sm text-slate-500">{user.name} · {formatDate(new Date().toISOString())}</p>
          </div>
          {pendingRequests.length > 0 && (
            <div className="bg-red-500 text-white text-sm font-bold w-7 h-7 rounded-full flex items-center justify-center">
              {pendingRequests.length}
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex bg-white rounded-xl p-1 gap-1 border border-slate-100 shadow-sm">
          {(["requests", "plan"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex-1 py-2.5 text-sm font-semibold rounded-lg transition-colors",
                activeTab === tab ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              {tab === "requests" ? `Requests${pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ""}` : `Today's Plan (${todayAlignments.length})`}
            </button>
          ))}
        </div>

        {/* ─── REQUESTS TAB ─── */}
        {activeTab === "requests" && (
          <div className="space-y-3">
            {/* Today's alignment mini-strip — context for PM */}
            {todayAlignments.length > 0 && (
              <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
                {todayAlignments.map((al) => {
                  const site = getSiteById(al.siteId);
                  const isPublished = al.status === "Published";
                  return (
                    <button
                      key={al.id}
                      onClick={() => setActiveTab("plan")}
                      className={cn(
                        "shrink-0 px-3 py-2 rounded-xl border text-left min-w-[160px]",
                        isPublished ? "bg-emerald-50 border-emerald-200" : "bg-white border-slate-200"
                      )}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        {isPublished && <Lock className="h-3 w-3 text-emerald-500" />}
                        <p className="text-xs font-bold text-slate-800 truncate">{site?.name}</p>
                      </div>
                      {al.assignedResources.length > 0 ? (
                        al.assignedResources.map((ar, i) => {
                          const res = getResourceById(ar.resourceId);
                          return (
                            <p key={i} className="text-[11px] text-slate-500 truncate">
                              {RESOURCE_TYPE_CONFIG[ar.role].icon} {res?.name}
                            </p>
                          );
                        })
                      ) : (
                        <p className="text-[11px] text-amber-600">Pending assignment</p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Pending requests — compact list */}
            {sorted.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-100 shadow-sm">
                <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                <p className="text-slate-500 text-sm font-medium">All caught up!</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
                {sorted.map((req) => {
                  const site = getSiteById(req.siteId);
                  const ss = getUserById(req.ssId);
                  const uCfg = URGENCY_CONFIG[req.urgency];
                  const rCfg = RESOURCE_TYPE_CONFIG[req.resourceType];
                  const yesterdayAl = getYesterdayAlignmentForSite(req.siteId);
                  const isExpanded = expandedId === req.id;
                  const isModifying = modifyingId === req.id;
                  const m = md(req.id);

                  return (
                    <div key={req.id}>
                      {/* Row */}
                      <div
                        onClick={() => setExpandedId(isExpanded ? null : req.id)}
                        className={cn(
                          "flex items-center gap-3 px-4 py-3.5 cursor-pointer active:bg-slate-50 transition-colors",
                          req.urgency === "Critical" && "bg-red-50/50",
                        )}
                      >
                        {/* Urgency indicator */}
                        <div className={cn(
                          "w-1 self-stretch rounded-full shrink-0",
                          req.urgency === "Critical" ? "bg-red-400" :
                          req.urgency === "Important" ? "bg-amber-400" : "bg-slate-200"
                        )} />

                        <span className="text-xl leading-none shrink-0">{rCfg.icon}</span>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <p className="text-sm font-bold text-slate-900 truncate">{site?.name}</p>
                            {req.urgency !== "Normal" && (
                              <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded-md", uCfg.bg, uCfg.color)}>
                                {req.urgency}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {req.resourceType} ×{req.quantity} · {req.customTimeSlot ?? req.timeRequirement} · {ss?.name}
                          </p>
                        </div>

                        {isExpanded
                          ? <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                          : <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />}
                      </div>

                      {/* Expanded */}
                      {isExpanded && (
                        <div className="px-4 pb-4 border-t border-slate-50">
                          {/* Work description */}
                          <div className="bg-slate-50 rounded-xl px-3.5 py-3 mt-3 mb-3">
                            <p className="text-sm text-slate-700 leading-relaxed">{req.workDescription}</p>
                          </div>

                          {/* Yesterday reference */}
                          {yesterdayAl && !isModifying && (
                            <div className="bg-blue-50 rounded-xl px-3.5 py-2.5 mb-3">
                              <p className="text-[11px] font-semibold text-blue-500 mb-1.5">Yesterday at this site</p>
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

                          {/* Modify panel */}
                          {isModifying && (
                            <div className="space-y-4 mb-3 pt-1">
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-bold text-indigo-600">Suggest changes</p>
                                <button onClick={() => setModifyingId(null)} className="text-slate-400">
                                  <X className="h-4 w-4" />
                                </button>
                              </div>

                              {/* Resource type */}
                              <div>
                                <p className="text-xs text-slate-400 mb-2">Resource type</p>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {(["Technician","Installer","Programmer","QCT"] as ResourceType[]).map((rt) => (
                                    <button
                                      key={rt}
                                      onClick={() => setModifyData((d) => ({ ...d, [req.id]: { ...m, resourceType: rt } }))}
                                      className={cn(
                                        "flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-sm font-semibold transition-all",
                                        m.resourceType === rt
                                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                          : "border-slate-200 bg-white text-slate-600"
                                      )}
                                    >
                                      <span>{RESOURCE_TYPE_CONFIG[rt].icon}</span> {rt}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Quantity */}
                              <div>
                                <p className="text-xs text-slate-400 mb-2">Quantity</p>
                                <div className="flex items-center gap-3">
                                  <button onClick={() => setModifyData((d) => ({ ...d, [req.id]: { ...m, quantity: Math.max(1, m.quantity - 1) } }))} className="w-10 h-10 rounded-full border-2 border-slate-200 text-slate-600 text-xl font-light flex items-center justify-center">−</button>
                                  <span className="text-2xl font-bold text-slate-900 w-8 text-center">{m.quantity}</span>
                                  <button onClick={() => setModifyData((d) => ({ ...d, [req.id]: { ...m, quantity: Math.min(8, m.quantity + 1) } }))} className="w-10 h-10 rounded-full border-2 border-indigo-500 bg-indigo-50 text-indigo-600 text-xl font-light flex items-center justify-center">+</button>
                                </div>
                              </div>

                              {/* Time */}
                              <div>
                                <div className="flex items-center justify-between mb-2">
                                  <p className="text-xs text-slate-400">Time</p>
                                  <span className="text-xs font-semibold text-indigo-600">{m.startTime} – {m.endTime}</span>
                                </div>
                                <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-2 mb-2">
                                  {START_TIMES.map((t) => (
                                    <button key={t} onClick={() => setModifyData((d) => ({ ...d, [req.id]: { ...m, startTime: t } }))} className={cn("shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-semibold", m.startTime === t ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600")}>{t}</button>
                                  ))}
                                </div>
                                <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
                                  {END_TIMES.map((t) => (
                                    <button key={t} onClick={() => setModifyData((d) => ({ ...d, [req.id]: { ...m, endTime: t } }))} className={cn("shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-semibold", m.endTime === t ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600")}>{t}</button>
                                  ))}
                                </div>
                              </div>

                              <input
                                type="text"
                                placeholder="Reason for change (visible to SS)..."
                                value={m.remarks}
                                onChange={(e) => setModifyData((d) => ({ ...d, [req.id]: { ...m, remarks: e.target.value } }))}
                                className="w-full bg-slate-50 border-2 border-slate-200 focus:border-indigo-400 rounded-xl px-3 py-2.5 text-sm focus:outline-none"
                              />

                              <button
                                onClick={() => handleModifyApprove(req.id, req.siteId)}
                                className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Confirm changes & approve
                              </button>
                            </div>
                          )}

                          {/* Reject remarks */}
                          {!isModifying && (
                            <input
                              type="text"
                              placeholder="Rejection reason (required to reject)..."
                              value={rejectRemarks[req.id] ?? ""}
                              onChange={(e) => setRejectRemarks((r) => ({ ...r, [req.id]: e.target.value }))}
                              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-red-400 rounded-xl px-3 py-2.5 text-sm focus:outline-none mb-3"
                            />
                          )}

                          {/* Action buttons */}
                          {!isModifying && (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleApprove(req.id, req.siteId)}
                                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Approve
                              </button>
                              <button
                                onClick={() => { setModifyingId(req.id); initModify(req.id); }}
                                className="flex-1 border-2 border-indigo-200 bg-indigo-50 text-indigo-700 font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
                              >
                                <Edit3 className="h-4 w-4" />
                                Modify
                              </button>
                              <button
                                onClick={() => handleReject(req.id)}
                                className="w-12 h-12 border-2 border-red-200 bg-red-50 text-red-600 rounded-xl flex items-center justify-center shrink-0"
                              >
                                <XCircle className="h-5 w-5" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Reviewed list */}
            {myRequests.filter((r) => r.status !== "Submitted" && r.status !== "Under Review").length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-2">Reviewed</p>
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
                  {myRequests.filter((r) => r.status !== "Submitted" && r.status !== "Under Review").map((req) => {
                    const site = getSiteById(req.siteId);
                    const sCfg = REQUEST_STATUS_CONFIG[req.status];
                    const rCfg = RESOURCE_TYPE_CONFIG[req.resourceType];
                    return (
                      <div key={req.id} className="flex items-center gap-3 px-4 py-3">
                        <span>{rCfg.icon}</span>
                        <span className="flex-1 text-sm font-medium text-slate-700 truncate">{site?.name}</span>
                        <span className="text-[11px] text-slate-400">{req.customTimeSlot ?? req.timeRequirement}</span>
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

        {/* ─── TODAY'S PLAN TAB ─── */}
        {activeTab === "plan" && (
          <div className="space-y-3">
            {todayAlignments.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-100 shadow-sm">
                <p className="text-slate-400 text-sm">No alignments yet. Approve requests to start building.</p>
              </div>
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
                    <div key={al.id} className={cn(
                      "bg-white rounded-2xl border shadow-sm overflow-hidden",
                      isPublished ? "border-emerald-200" : "border-slate-100"
                    )}>
                      <div className="px-4 py-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-bold text-slate-900">{site?.name}</p>
                            <p className="text-xs text-slate-500 mt-0.5">SS: {ss?.name}</p>
                          </div>
                          {isPublished
                            ? <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200"><Lock className="h-3 w-3" />Published</div>
                            : <div className="text-xs font-semibold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">Draft</div>
                          }
                        </div>

                        {al.assignedResources.length > 0 ? (
                          <div className="space-y-2 mb-3">
                            {al.assignedResources.map((ar, i) => {
                              const res = getResourceById(ar.resourceId);
                              const rCfg = RESOURCE_TYPE_CONFIG[ar.role];
                              return (
                                <div key={i} className="flex items-center gap-3 bg-slate-50 rounded-xl px-3 py-2.5">
                                  <span className="text-lg">{rCfg.icon}</span>
                                  <div className="flex-1">
                                    <p className="text-sm font-bold text-slate-800">{res?.name ?? "—"}</p>
                                    <p className="text-xs text-slate-500">{ar.role} · {ar.timeSlot}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 mb-3">
                            <p className="text-xs text-amber-700 font-medium">No resources assigned yet</p>
                          </div>
                        )}

                        <p className="text-xs text-slate-400 italic leading-relaxed">{al.workDescription}</p>

                        {!isPublished && (
                          <button
                            onClick={() => { setAssigningAlId(al.id); setAssignSlot("Full Day"); }}
                            className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-slate-200 rounded-xl text-sm font-semibold text-slate-400 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          >
                            <UserPlus className="h-4 w-4" />
                            Add person
                          </button>
                        )}
                      </div>

                      {!isPublished && (
                        <div className="border-t border-slate-100 px-4 py-3">
                          <button
                            onClick={() => { publishAlignment(al.id); toast.success("Alignment published!"); }}
                            disabled={al.assignedResources.length === 0}
                            className="w-full bg-emerald-500 disabled:opacity-40 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
                          >
                            <Send className="h-4 w-4" />
                            Publish & notify
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  onClick={copyForWhatsApp}
                  className="w-full flex items-center justify-center gap-2 py-3.5 bg-white border border-slate-200 rounded-2xl text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-50 transition-colors"
                >
                  <Copy className="h-4 w-4" />
                  Copy for WhatsApp
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Assign person bottom sheet */}
      <BottomSheet open={!!assigningAlId} onClose={() => setAssigningAlId(null)}>
        {assigningAlId && (
          <div className="px-4 pb-8 pt-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-base font-bold text-slate-900">Add person</p>
              <button onClick={() => setAssigningAlId(null)} className="text-slate-400 p-1"><X className="h-5 w-5" /></button>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400 mb-2">Time slot</p>
              <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                {["Full Day","Morning","Afternoon","Half Day"].map((slot) => (
                  <button key={slot} onClick={() => setAssignSlot(slot)} className={cn("shrink-0 px-3.5 py-2 rounded-xl border-2 text-sm font-semibold transition-all", assignSlot === slot ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600")}>{slot}</button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400 mb-2">Available people</p>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {resources.filter((r) => r.isActive && (r.availability === "Free" || r.availability === "Half Day Available")).length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">No free resources</p>
                ) : (
                  resources.filter((r) => r.isActive && (r.availability === "Free" || r.availability === "Half Day Available")).map((res) => {
                    const rCfg = RESOURCE_TYPE_CONFIG[res.resourceType];
                    return (
                      <button key={res.id} onClick={() => handleAssign(assigningAlId, res.id)} className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 transition-all text-left">
                        <span className="text-xl">{rCfg.icon}</span>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-slate-800">{res.name}</p>
                          <p className="text-xs text-slate-400">{res.resourceType} · {res.availability}</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </BottomSheet>
    </AppShell>
  );
}
