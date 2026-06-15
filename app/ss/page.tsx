"use client";
import { useState } from "react";
import { useStore } from "@/store";
import { AppShell } from "@/components/shared/app-shell";
import { Card, CardSection } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, StatusDot } from "@/components/ui/badge";
import {
  cn, formatDate, todayISO, tomorrowISO,
  URGENCY_CONFIG, REQUEST_STATUS_CONFIG, RESOURCE_TYPE_CONFIG,
} from "@/lib/utils";
import type { ResourceType, Urgency } from "@/lib/types";
import { toast } from "sonner";
import {
  CheckCircle2, Clock, ChevronRight, Plus, RotateCcw, X, Repeat2,
} from "lucide-react";

type Step = "home" | "form" | "success";
type EndMode = "endtime" | "hours";

const START_TIMES = ["7 AM", "8 AM", "9 AM", "10 AM", "11 AM", "12 PM", "1 PM", "2 PM"];
const END_TIMES   = ["10 AM", "11 AM", "12 PM", "1 PM", "2 PM", "3 PM", "4 PM", "5 PM", "6 PM", "7 PM"];
const DURATIONS   = ["1 hr", "2 hrs", "3 hrs", "4 hrs", "6 hrs", "8 hrs"];

const QUICK_SLOTS: { label: string; start: string; end: string }[] = [
  { label: "Full Day",   start: "9 AM",  end: "6 PM"  },
  { label: "Morning",    start: "9 AM",  end: "1 PM"  },
  { label: "Afternoon",  start: "1 PM",  end: "6 PM"  },
];

export default function SSPage() {
  const {
    currentUserId, getUserById, getSitesForSS, getYesterdayAlignmentForSite,
    getResourceById, getSiteById, submitRequest, requests,
  } = useStore();

  const user = getUserById(currentUserId);
  const sites = user ? getSitesForSS(user.id) : [];
  const [step, setStep] = useState<Step>("home");
  const [selectedSiteId, setSelectedSiteId] = useState(sites[0]?.id ?? "");

  // Time state
  const [quickSlot, setQuickSlot] = useState<string>("Full Day");
  const [startTime, setStartTime] = useState("9 AM");
  const [endMode, setEndMode] = useState<EndMode>("endtime");
  const [endTime, setEndTime] = useState("6 PM");
  const [duration, setDuration] = useState("8 hrs");
  const [useCustomTime, setUseCustomTime] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    resourceType: "Technician" as ResourceType,
    quantity: 1,
    workDescription: "",
    urgency: "Normal" as Urgency,
    notes: "",
    dateRequired: tomorrowISO(),
  });

  if (!user) return null;

  const myRequests = requests.filter((r) => r.ssId === user.id).slice(0, 10);
  const selectedSite = getSiteById(selectedSiteId);
  const yesterdayAl = selectedSiteId ? getYesterdayAlignmentForSite(selectedSiteId) : undefined;

  function getResolvedTimeSlot(): string {
    if (!useCustomTime) {
      const q = QUICK_SLOTS.find((s) => s.label === quickSlot);
      return q ? `${q.start} – ${q.end}` : quickSlot;
    }
    if (endMode === "endtime") return `${startTime} – ${endTime}`;
    return `${startTime} for ${duration}`;
  }

  function handleRepeatYesterday() {
    if (!yesterdayAl || !selectedSite) return;
    submitRequest({
      siteId: selectedSiteId,
      ssId: user!.id,
      pmId: selectedSite.pmId,
      dateRequired: tomorrowISO(),
      resourceType: yesterdayAl.assignedResources[0]?.role ?? "Technician",
      quantity: yesterdayAl.assignedResources.length,
      timeRequirement: "Full Day",
      customTimeSlot: "9 AM – 6 PM",
      workDescription: yesterdayAl.workDescription + " (repeated)",
      urgency: "Normal",
      isRepeatFromYesterday: true,
    });
    toast.success("Repeat alignment requested!");
    setStep("success");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSite) return;
    submitRequest({
      siteId: selectedSiteId,
      ssId: user!.id,
      pmId: selectedSite.pmId,
      ...formData,
      timeRequirement: "Custom",
      customTimeSlot: getResolvedTimeSlot(),
      isRepeatFromYesterday: false,
    });
    toast.success("Request submitted to PM!");
    setStep("success");
  }

  if (step === "success") {
    return (
      <AppShell>
        <div className="max-w-md mx-auto flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900">Request Submitted</h2>
          <p className="text-slate-500 text-sm">Your PM has been notified and will review shortly.</p>
          <Button onClick={() => setStep("home")} variant="secondary" className="mt-2">
            Back to Home
          </Button>
        </div>
      </AppShell>
    );
  }

  if (step === "form") {
    const resolvedSlot = getResolvedTimeSlot();

    return (
      <AppShell>
        <div className="max-w-md mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <button onClick={() => setStep("home")} className="p-2 rounded-xl hover:bg-slate-100">
              <X className="h-5 w-5 text-slate-500" />
            </button>
            <div>
              <h1 className="font-semibold text-slate-900">Request Manpower</h1>
              <p className="text-xs text-slate-500">{selectedSite?.name}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Site selector */}
            {sites.length > 1 && (
              <Card>
                <CardSection>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-2">Site</label>
                  <div className="space-y-1.5">
                    {sites.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSiteId(s.id)}
                        className={cn(
                          "w-full text-left px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors",
                          selectedSiteId === s.id
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 hover:border-slate-300"
                        )}
                      >
                        {s.name}
                        <span className="ml-2 text-xs text-slate-400 font-normal">{s.location}</span>
                      </button>
                    ))}
                  </div>
                </CardSection>
              </Card>
            )}

            {/* Date */}
            <Card>
              <CardSection>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-2">Date Required</label>
                <div className="flex gap-2">
                  {[todayISO(), tomorrowISO()].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setFormData((f) => ({ ...f, dateRequired: d }))}
                      className={cn(
                        "flex-1 py-2.5 rounded-xl border text-sm font-medium transition-colors",
                        formData.dateRequired === d
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 hover:border-slate-300 text-slate-700"
                      )}
                    >
                      {d === todayISO() ? "Today" : "Tomorrow"}
                    </button>
                  ))}
                </div>
              </CardSection>
            </Card>

            {/* Resource type */}
            <Card>
              <CardSection>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-2">Resource Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Technician", "Installer", "Programmer", "QCT"] as ResourceType[]).map((rt) => {
                    const cfg = RESOURCE_TYPE_CONFIG[rt];
                    return (
                      <button
                        key={rt}
                        type="button"
                        onClick={() => setFormData((f) => ({ ...f, resourceType: rt }))}
                        className={cn(
                          "py-3 px-3 rounded-xl border text-sm font-medium transition-colors flex items-center gap-2",
                          formData.resourceType === rt
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 hover:border-slate-300 text-slate-700"
                        )}
                      >
                        <span>{cfg.icon}</span>
                        {rt}
                      </button>
                    );
                  })}
                </div>
              </CardSection>
            </Card>

            {/* Quantity */}
            <Card>
              <CardSection>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-2">How Many People?</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFormData((f) => ({ ...f, quantity: n }))}
                      className={cn(
                        "flex-1 py-3 rounded-xl border text-sm font-semibold transition-colors",
                        formData.quantity === n
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 hover:border-slate-300 text-slate-700"
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </CardSection>
            </Card>

            {/* ─── TIME SECTION ─── */}
            <Card>
              <CardSection>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Time Required</label>
                  {/* Preview pill */}
                  <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full">
                    {resolvedSlot}
                  </span>
                </div>

                {/* Quick picks */}
                {!useCustomTime ? (
                  <>
                    <div className="flex gap-2 mb-3">
                      {QUICK_SLOTS.map((q) => (
                        <button
                          key={q.label}
                          type="button"
                          onClick={() => setQuickSlot(q.label)}
                          className={cn(
                            "flex-1 py-2.5 rounded-xl border text-sm font-medium transition-colors",
                            quickSlot === q.label
                              ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 hover:border-slate-300 text-slate-700"
                          )}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setUseCustomTime(true)}
                      className="w-full py-2 text-xs text-indigo-600 font-medium hover:underline"
                    >
                      Set a specific time instead →
                    </button>
                  </>
                ) : (
                  <>
                    {/* Start time */}
                    <p className="text-xs font-medium text-slate-500 mb-1.5">Start Time</p>
                    <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3">
                      {START_TIMES.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setStartTime(t)}
                          className={cn(
                            "shrink-0 px-3 py-2 rounded-xl border text-sm font-medium transition-colors",
                            startTime === t
                              ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 text-slate-700"
                          )}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    {/* End mode toggle */}
                    <div className="flex bg-slate-100 rounded-xl p-1 gap-1 mb-3">
                      <button
                        type="button"
                        onClick={() => setEndMode("endtime")}
                        className={cn(
                          "flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors",
                          endMode === "endtime" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                        )}
                      >
                        End Time
                      </button>
                      <button
                        type="button"
                        onClick={() => setEndMode("hours")}
                        className={cn(
                          "flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors",
                          endMode === "hours" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                        )}
                      >
                        No. of Hours
                      </button>
                    </div>

                    {endMode === "endtime" ? (
                      <>
                        <p className="text-xs font-medium text-slate-500 mb-1.5">End Time</p>
                        <div className="flex gap-1.5 overflow-x-auto pb-2">
                          {END_TIMES.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setEndTime(t)}
                              className={cn(
                                "shrink-0 px-3 py-2 rounded-xl border text-sm font-medium transition-colors",
                                endTime === t
                                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                  : "border-slate-200 text-slate-700"
                              )}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-xs font-medium text-slate-500 mb-1.5">Duration</p>
                        <div className="flex gap-1.5 flex-wrap">
                          {DURATIONS.map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setDuration(d)}
                              className={cn(
                                "px-3 py-2 rounded-xl border text-sm font-medium transition-colors",
                                duration === d
                                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                  : "border-slate-200 text-slate-700"
                              )}
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setUseCustomTime(false)}
                      className="w-full pt-3 text-xs text-slate-400 font-medium hover:text-slate-600"
                    >
                      ← Back to quick picks
                    </button>
                  </>
                )}
              </CardSection>
            </Card>

            {/* Work description */}
            <Card>
              <CardSection>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-2">
                  Work Planned
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="What needs to be done? e.g. Testing + keypad programming in living room"
                  value={formData.workDescription}
                  onChange={(e) => setFormData((f) => ({ ...f, workDescription: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
                />
              </CardSection>
            </Card>

            {/* Urgency */}
            <Card>
              <CardSection>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-2">Urgency</label>
                <div className="flex gap-2">
                  {(["Normal", "Important", "Critical"] as Urgency[]).map((u) => {
                    const cfg = URGENCY_CONFIG[u];
                    return (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setFormData((f) => ({ ...f, urgency: u }))}
                        className={cn(
                          "flex-1 py-2.5 rounded-xl border text-sm font-medium transition-colors",
                          formData.urgency === u
                            ? `border-current ${cfg.bg} ${cfg.color}`
                            : "border-slate-200 hover:border-slate-300 text-slate-700"
                        )}
                      >
                        {u}
                      </button>
                    );
                  })}
                </div>
              </CardSection>
            </Card>

            {/* Notes */}
            <Card>
              <CardSection>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-2">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  placeholder="Any dependency, special requirement…"
                  value={formData.notes}
                  onChange={(e) => setFormData((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </CardSection>
            </Card>

            <Button type="submit" size="lg" className="w-full">
              Submit Request to PM
            </Button>
            <div className="h-6" />
          </form>
        </div>
      </AppShell>
    );
  }

  // ─── Home screen ───────────────────────────────────────────────────────────
  return (
    <AppShell>
      <div className="max-w-md mx-auto space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Good morning, {user.name.split(" ")[0]} 👋</h1>
          <p className="text-sm text-slate-500 mt-0.5">{formatDate(new Date().toISOString())}</p>
        </div>

        {sites.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {sites.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSiteId(s.id)}
                className={cn(
                  "shrink-0 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors",
                  selectedSiteId === s.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "border-slate-200 text-slate-600 hover:border-slate-300"
                )}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}

        {/* Yesterday's alignment */}
        {yesterdayAl ? (
          <Card>
            <CardSection className="pb-2">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Yesterday&apos;s Alignment</span>
                <Badge className="bg-slate-100 text-slate-500">Ref</Badge>
              </div>
              <p className="font-semibold text-slate-900 mb-2 text-sm">{selectedSite?.name}</p>
              <div className="space-y-1.5">
                {yesterdayAl.assignedResources.map((ar, i) => {
                  const res = getResourceById(ar.resourceId);
                  const cfg = RESOURCE_TYPE_CONFIG[ar.role];
                  return (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <span>{cfg.icon}</span>
                      <span className="font-medium text-slate-800">{res?.name ?? ar.resourceId}</span>
                      <span className="text-slate-400 text-xs">· {ar.timeSlot}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500 mt-2 italic">{yesterdayAl.workDescription}</p>
            </CardSection>
            <div className="border-t border-slate-100 p-3">
              <p className="text-sm font-medium text-slate-700 mb-2 text-center">Need the same team again?</p>
              <div className="grid grid-cols-3 gap-2">
                <Button variant="success" size="sm" className="flex-col h-auto py-2.5 gap-1 text-xs" onClick={handleRepeatYesterday}>
                  <Repeat2 className="h-4 w-4" />
                  Repeat Same
                </Button>
                <Button variant="secondary" size="sm" className="flex-col h-auto py-2.5 gap-1 text-xs" onClick={() => setStep("form")}>
                  <RotateCcw className="h-4 w-4" />
                  Need Changes
                </Button>
                <Button variant="ghost" size="sm" className="flex-col h-auto py-2.5 gap-1 text-xs text-slate-500">
                  <X className="h-4 w-4" />
                  No Manpower
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          <Card>
            <CardSection className="text-center py-6">
              <Clock className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-500">No alignment found for yesterday</p>
            </CardSection>
          </Card>
        )}

        <Button size="lg" className="w-full" onClick={() => setStep("form")}>
          <Plus className="h-5 w-5" />
          New Manpower Request
        </Button>

        {myRequests.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-slate-700 mb-3">My Requests</h2>
            <div className="space-y-2">
              {myRequests.map((req) => {
                const site = getSiteById(req.siteId);
                const sCfg = REQUEST_STATUS_CONFIG[req.status];
                const uCfg = URGENCY_CONFIG[req.urgency];
                const rCfg = RESOURCE_TYPE_CONFIG[req.resourceType];
                return (
                  <Card key={req.id}>
                    <CardSection className="py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm">{rCfg.icon}</span>
                            <p className="font-semibold text-sm text-slate-900 truncate">{site?.name}</p>
                          </div>
                          <p className="text-xs text-slate-500 truncate">{req.workDescription}</p>
                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            <Badge className={cn(sCfg.bg, sCfg.color)}>
                              <StatusDot className={sCfg.dot} />
                              {req.status}
                            </Badge>
                            <Badge className={cn(uCfg.bg, uCfg.color)}>{req.urgency}</Badge>
                            {req.customTimeSlot && (
                              <span className="text-[11px] text-slate-400">{req.customTimeSlot}</span>
                            )}
                          </div>
                          {req.pmRemarks && (
                            <p className="text-xs text-amber-700 mt-1 italic">PM: &quot;{req.pmRemarks}&quot;</p>
                          )}
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-300 shrink-0 mt-1" />
                      </div>
                    </CardSection>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        <div className="h-24" />
      </div>
    </AppShell>
  );
}
