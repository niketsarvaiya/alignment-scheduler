"use client";
import { useState } from "react";
import { useStore } from "@/store";
import { AppShell } from "@/components/shared/app-shell";
import { Card, CardSection } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, StatusDot } from "@/components/ui/badge";
import {
  cn, formatDate, todayISO, URGENCY_CONFIG, REQUEST_STATUS_CONFIG,
  RESOURCE_TYPE_CONFIG, AVAILABILITY_CONFIG,
} from "@/lib/utils";
import type { RequestStatus, ResourceType } from "@/lib/types";
import { toast } from "sonner";
import {
  CheckCircle2, XCircle, Edit3, ChevronDown, ChevronUp,
  AlertTriangle, Users, CalendarCheck, Copy, Send, Lock,
} from "lucide-react";

export default function PMPage() {
  const {
    currentUserId, getUserById, getRequestsForPM, getSiteById, resources,
    updateRequestStatus, createAlignment, alignments, publishAlignment,
    getYesterdayAlignmentForSite, getResourceById, users,
  } = useStore();

  const user = getUserById(currentUserId);
  const myRequests = user ? getRequestsForPM(user.id) : [];
  const [expandedReq, setExpandedReq] = useState<string | null>(null);
  const [rejectRemarks, setRejectRemarks] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<"requests" | "plan">("requests");

  const todayAlignments = alignments.filter(
    (a) => a.date === todayISO() && (user ? a.pmId === user.id : true)
  );

  const pendingRequests = myRequests.filter(
    (r) => r.status === "Submitted" || r.status === "Under Review"
  );
  const allRequests = myRequests;

  function handleApprove(reqId: string, siteId: string) {
    updateRequestStatus(reqId, "Approved");
    // Auto-create alignment draft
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
    toast.success("Request approved — alignment draft created");
  }

  function handleReject(reqId: string) {
    const remarks = rejectRemarks[reqId] ?? "";
    updateRequestStatus(reqId, "Rejected", remarks);
    toast.error("Request rejected");
  }

  function handlePublish(alignmentId: string) {
    publishAlignment(alignmentId);
    toast.success("Alignment published! Notifications sent.");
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

  const URGENCY_ORDER: Record<string, number> = { Critical: 0, Important: 1, Normal: 2 };
  const sorted = [...pendingRequests].sort(
    (a, b) => URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency]
  );

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">PM Dashboard</h1>
            <p className="text-sm text-slate-500">{formatDate(new Date().toISOString())} · {user.name}</p>
          </div>
          <div className="flex gap-2">
            <Badge className="bg-amber-100 text-amber-700 text-sm px-3 py-1">
              {pendingRequests.length} pending
            </Badge>
          </div>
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
              {tab === "requests" ? `Requests (${pendingRequests.length})` : `Today's Plan (${todayAlignments.length})`}
            </button>
          ))}
        </div>

        {activeTab === "requests" && (
          <div className="space-y-3">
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

                return (
                  <Card key={req.id} className={cn(
                    req.urgency === "Critical" && "ring-2 ring-red-400 ring-offset-1",
                    req.urgency === "Important" && "ring-1 ring-amber-300"
                  )}>
                    <CardSection className="pb-2">
                      {/* Top row */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={cn(yCfg.bg, yCfg.color, "font-semibold")}>
                              {req.urgency === "Critical" && <AlertTriangle className="h-3 w-3" />}
                              {req.urgency}
                            </Badge>
                            <span className="text-sm">{rCfg.icon}</span>
                            <span className="font-semibold text-slate-900 text-sm">{req.resourceType}</span>
                            <span className="text-slate-400 text-xs">×{req.quantity}</span>
                          </div>
                          <p className="font-semibold text-slate-800">{site?.name}</p>
                          <p className="text-xs text-slate-500">SS: {ss?.name} · {req.timeRequirement}</p>
                        </div>
                        <button
                          onClick={() => setExpandedReq(isExpanded ? null : req.id)}
                          className="p-1 rounded-lg hover:bg-slate-100"
                        >
                          {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                        </button>
                      </div>

                      <p className="text-sm text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                        {req.workDescription}
                      </p>

                      {isExpanded && (
                        <div className="mt-3 space-y-3">
                          {/* Yesterday ref */}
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

                          {/* Reject remarks */}
                          <input
                            type="text"
                            placeholder="PM remarks (for rejection / modification)…"
                            value={rejectRemarks[req.id] ?? ""}
                            onChange={(e) =>
                              setRejectRemarks((r) => ({ ...r, [req.id]: e.target.value }))
                            }
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                          />
                        </div>
                      )}
                    </CardSection>

                    {/* Actions */}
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
                        onClick={() => { updateRequestStatus(req.id, "Under Review"); toast.info("Marked under review"); }}
                      >
                        <Edit3 className="h-4 w-4" />
                        Hold
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleReject(req.id)}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                );
              })
            )}

            {/* All requests summary */}
            {allRequests.length > pendingRequests.length && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2 px-1">All Requests</p>
                <div className="space-y-2">
                  {allRequests.filter((r) => r.status !== "Submitted" && r.status !== "Under Review").map((req) => {
                    const site = getSiteById(req.siteId);
                    const sCfg = REQUEST_STATUS_CONFIG[req.status];
                    const rCfg = RESOURCE_TYPE_CONFIG[req.resourceType];
                    return (
                      <div key={req.id} className="flex items-center gap-3 px-3 py-2.5 bg-white rounded-xl border border-slate-100">
                        <span>{rCfg.icon}</span>
                        <span className="flex-1 text-sm font-medium text-slate-700 truncate">{site?.name}</span>
                        <Badge className={cn(sCfg.bg, sCfg.color, "text-xs")}>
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
                  return (
                    <Card key={al.id} className={cn(isPublished && "ring-1 ring-emerald-300")}>
                      <CardSection>
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-bold text-slate-900">{site?.name}</p>
                            <p className="text-xs text-slate-500">SS: {ss?.name}</p>
                          </div>
                          {isPublished && (
                            <Badge className="bg-emerald-100 text-emerald-700">
                              <Lock className="h-3 w-3" />
                              Published
                            </Badge>
                          )}
                        </div>

                        {al.assignedResources.length > 0 ? (
                          <div className="space-y-2 mb-3">
                            {al.assignedResources.map((ar, i) => {
                              const res = getResourceById(ar.resourceId);
                              const rCfg = RESOURCE_TYPE_CONFIG[ar.role];
                              return (
                                <div key={i} className="flex items-center gap-3 bg-slate-50 rounded-xl px-3 py-2">
                                  <span className="text-base">{rCfg.icon}</span>
                                  <div className="flex-1">
                                    <p className="text-sm font-semibold text-slate-800">{res?.name ?? "—"}</p>
                                    <p className="text-xs text-slate-500">{ar.role} · {ar.timeSlot}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="bg-amber-50 rounded-xl px-3 py-2 mb-3">
                            <p className="text-xs text-amber-700">No resources assigned yet. Go to Availability to assign.</p>
                          </div>
                        )}

                        <p className="text-xs text-slate-500 italic">{al.workDescription}</p>
                      </CardSection>

                      {!isPublished && (
                        <div className="border-t border-slate-100 p-3 flex gap-2">
                          <Button
                            variant="success"
                            size="sm"
                            className="flex-1"
                            onClick={() => handlePublish(al.id)}
                            disabled={al.assignedResources.length === 0}
                          >
                            <Send className="h-4 w-4" />
                            Publish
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
