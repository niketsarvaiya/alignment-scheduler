"use client";
import { useState, useRef } from "react";
import { useStore } from "@/store";
import { AppShell } from "@/components/shared/app-shell";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Badge, StatusDot } from "@/components/ui/badge";
import {
  cn, formatDate, todayISO, tomorrowISO,
  URGENCY_CONFIG, REQUEST_STATUS_CONFIG, RESOURCE_TYPE_CONFIG,
} from "@/lib/utils";
import type { ResourceType, Urgency, Site } from "@/lib/types";
import { toast } from "sonner";
import {
  Plus, CheckCircle2, ChevronRight, Repeat2, ArrowRight,
  ArrowLeft, Zap, Clock,
} from "lucide-react";

// ── Time config ──────────────────────────────────────────────────────────────
const QUICK_SLOTS = [
  { label: "Full Day",  start: "9 AM",  end: "6 PM" },
  { label: "Morning",   start: "9 AM",  end: "1 PM" },
  { label: "Afternoon", start: "1 PM",  end: "6 PM" },
];
const START_TIMES = ["7 AM","8 AM","9 AM","10 AM","11 AM","12 PM","1 PM","2 PM"];
const END_TIMES   = ["10 AM","11 AM","12 PM","1 PM","2 PM","3 PM","4 PM","5 PM","6 PM","7 PM"];

// ── Types ─────────────────────────────────────────────────────────────────────
type Step = 1 | 2 | 3;

interface FormState {
  resourceType: ResourceType;
  quantity: number;
  dateRequired: string;
  quickSlot: string;
  useCustomTime: boolean;
  startTime: string;
  endTime: string;
  workDescription: string;
  urgency: Urgency;
  notes: string;
}

const defaultForm = (): FormState => ({
  resourceType: "Technician",
  quantity: 1,
  dateRequired: tomorrowISO(),
  quickSlot: "Full Day",
  useCustomTime: false,
  startTime: "9 AM",
  endTime: "6 PM",
  workDescription: "",
  urgency: "Normal",
  notes: "",
});

// ── Resource type tile ────────────────────────────────────────────────────────
const RESOURCE_TILES: { type: ResourceType; emoji: string; label: string; hint: string }[] = [
  { type: "Technician",  emoji: "⚙️",  label: "Technician",  hint: "Testing & commissioning" },
  { type: "Installer",   emoji: "🔧",  label: "Installer",   hint: "Wiring & hardware" },
  { type: "Programmer",  emoji: "💻",  label: "Programmer",  hint: "Keypad & software" },
  { type: "QCT",         emoji: "✅",  label: "QCT",         hint: "Quality check" },
];

// ── Main component ────────────────────────────────────────────────────────────
export default function SSPage() {
  const {
    currentUserId, getUserById, getSitesForSS, getYesterdayAlignmentForSite,
    getResourceById, getSiteById, submitRequest, requests,
  } = useStore();

  const user = getUserById(currentUserId);
  const sites = user ? getSitesForSS(user.id) : [];

  const [selectedSiteId, setSelectedSiteId] = useState(sites[0]?.id ?? "");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [dir, setDir] = useState<"forward" | "back">("forward");
  const [form, setForm] = useState<FormState>(defaultForm());

  if (!user) return null;

  const myRequests = requests.filter((r) => r.ssId === user.id).slice(0, 8);
  const selectedSite = getSiteById(selectedSiteId);
  const yesterdayAl = selectedSiteId ? getYesterdayAlignmentForSite(selectedSiteId) : undefined;

  function getTimeSlot() {
    if (!form.useCustomTime) {
      const q = QUICK_SLOTS.find((s) => s.label === form.quickSlot);
      return q ? `${q.start} – ${q.end}` : form.quickSlot;
    }
    return `${form.startTime} – ${form.endTime}`;
  }

  function openWizard() {
    setForm(defaultForm());
    setStep(1);
    setWizardOpen(true);
  }

  function goNext() {
    setDir("forward");
    setStep((s) => Math.min(s + 1, 3) as Step);
  }

  function goBack() {
    setDir("back");
    setStep((s) => Math.max(s - 1, 1) as Step);
  }

  function handleRepeat() {
    if (!yesterdayAl || !selectedSite) return;
    submitRequest({
      siteId: selectedSiteId, ssId: user!.id, pmId: selectedSite.pmId,
      dateRequired: tomorrowISO(),
      resourceType: yesterdayAl.assignedResources[0]?.role ?? "Technician",
      quantity: yesterdayAl.assignedResources.length,
      timeRequirement: "Custom",
      customTimeSlot: "9 AM – 6 PM",
      workDescription: yesterdayAl.workDescription + " (repeated)",
      urgency: "Normal",
      isRepeatFromYesterday: true,
    });
    toast.success("Request sent to PM!");
  }

  function handleSubmit() {
    if (!selectedSite || !form.workDescription.trim()) {
      toast.error("Describe the work first");
      return;
    }
    submitRequest({
      siteId: selectedSiteId, ssId: user!.id, pmId: selectedSite.pmId,
      dateRequired: form.dateRequired,
      resourceType: form.resourceType,
      quantity: form.quantity,
      timeRequirement: "Custom",
      customTimeSlot: getTimeSlot(),
      workDescription: form.workDescription,
      urgency: form.urgency,
      isRepeatFromYesterday: false,
    });
    toast.success("Request sent to PM!");
    setWizardOpen(false);
  }

  function set<K extends keyof FormState>(key: K, val: FormState[K]) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <AppShell>
      <div className="max-w-md mx-auto px-4 pt-5 pb-6 space-y-5">

        {/* Greeting */}
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Good morning, {user.name.split(" ")[0]} 👋
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{formatDate(new Date().toISOString())}</p>
        </div>

        {/* Site tabs */}
        {sites.length > 1 && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
            {sites.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSiteId(s.id)}
                className={cn(
                  "shrink-0 px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors",
                  selectedSiteId === s.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "border-slate-200 text-slate-600 bg-white"
                )}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}

        {/* Yesterday's alignment reference */}
        {yesterdayAl ? (
          <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100">
            <div className="px-4 pt-4 pb-3">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-xs font-semibold text-slate-400">Yesterday at {selectedSite?.name}</p>
              </div>

              <div className="space-y-2.5">
                {yesterdayAl.assignedResources.map((ar, i) => {
                  const res = getResourceById(ar.resourceId);
                  const cfg = RESOURCE_TYPE_CONFIG[ar.role];
                  return (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg leading-none">{cfg.icon}</span>
                        <div>
                          <p className="text-sm font-semibold text-slate-800 leading-tight">
                            {res?.name ?? ar.resourceId}
                          </p>
                          <p className="text-xs text-slate-400">{ar.role}</p>
                        </div>
                      </div>
                      <span className="text-xs text-slate-400 font-medium">{ar.timeSlot}</span>
                    </div>
                  );
                })}
              </div>

              {yesterdayAl.workDescription && (
                <p className="text-xs text-slate-400 mt-3 italic leading-relaxed">
                  {yesterdayAl.workDescription}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="border-t border-slate-100 px-4 py-3 space-y-2">
              <button
                onClick={handleRepeat}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-semibold text-sm py-3 rounded-xl transition-colors"
              >
                <Repeat2 className="h-4 w-4" />
                Same team tomorrow
              </button>
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={openWizard}
                  className="text-sm text-indigo-600 font-medium py-1"
                >
                  Request changes
                </button>
                <span className="text-slate-200">·</span>
                <button className="text-sm text-slate-400 font-medium py-1">
                  No manpower needed
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm text-center">
            <Clock className="h-7 w-7 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-500">No alignment for yesterday</p>
            <button
              onClick={openWizard}
              className="mt-3 text-sm font-semibold text-indigo-600"
            >
              New request →
            </button>
          </div>
        )}

        {/* My Requests */}
        {myRequests.length > 0 && (
          <div>
            <h2 className="text-xs font-semibold text-slate-400 mb-2 px-0.5">My Requests</h2>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
              {myRequests.map((req) => {
                const site = getSiteById(req.siteId);
                const sCfg = REQUEST_STATUS_CONFIG[req.status];
                const uCfg = URGENCY_CONFIG[req.urgency];
                const rCfg = RESOURCE_TYPE_CONFIG[req.resourceType];
                return (
                  <div key={req.id} className="flex items-center gap-3 px-4 py-3.5">
                    <span className="text-xl leading-none shrink-0">{rCfg.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-semibold text-slate-800 truncate">{site?.name}</p>
                        {req.urgency !== "Normal" && (
                          <Badge className={cn(uCfg.bg, uCfg.color, "text-[10px] py-0.5")}>{req.urgency}</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge className={cn(sCfg.bg, sCfg.color, "text-[10px] py-0.5")}>
                          <StatusDot className={sCfg.dot} />
                          {req.status}
                        </Badge>
                        {req.customTimeSlot && (
                          <span className="text-[11px] text-slate-400">{req.customTimeSlot}</span>
                        )}
                      </div>
                      {req.pmRemarks && (
                        <p className="text-xs text-amber-600 mt-1">PM: "{req.pmRemarks}"</p>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300 shrink-0" />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* FAB — New Request */}
      <button
        onClick={openWizard}
        className="fixed bottom-20 right-4 z-20 md:bottom-6 w-14 h-14 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-full shadow-lg shadow-indigo-500/30 flex items-center justify-center transition-colors"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* ── Wizard Bottom Sheet ─────────────────────────────────────────────── */}
      <BottomSheet
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        fullHeight
      >
        <WizardContent
          step={step}
          dir={dir}
          form={form}
          set={set}
          sites={sites}
          selectedSiteId={selectedSiteId}
          setSelectedSiteId={setSelectedSiteId}
          getTimeSlot={getTimeSlot}
          onNext={goNext}
          onBack={goBack}
          onSubmit={handleSubmit}
          onClose={() => setWizardOpen(false)}
        />
      </BottomSheet>
    </AppShell>
  );
}

// ── Wizard Content ─────────────────────────────────────────────────────────────
function WizardContent({
  step, dir, form, set, sites, selectedSiteId, setSelectedSiteId,
  getTimeSlot, onNext, onBack, onSubmit, onClose,
}: {
  step: Step; dir: "forward" | "back";
  form: FormState;
  set: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
  sites: Site[];
  selectedSiteId: string; setSelectedSiteId: (id: string) => void;
  getTimeSlot: () => string;
  onNext: () => void; onBack: () => void; onSubmit: () => void; onClose: () => void;
}) {
  const timeSlot = getTimeSlot();

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-100">
        <button onClick={onClose} className="text-slate-400 p-1">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-900">
            {step === 1 ? "Who do you need?" : step === 2 ? "When?" : "What's the work?"}
          </p>
        </div>
        {/* Step dots */}
        <div className="flex items-center gap-1.5">
          {([1, 2, 3] as Step[]).map((s) => (
            <div
              key={s}
              className={cn(
                "rounded-full transition-all duration-300",
                s === step ? "w-5 h-2 bg-indigo-600" : s < step ? "w-2 h-2 bg-indigo-300" : "w-2 h-2 bg-slate-200"
              )}
            />
          ))}
        </div>
      </div>

      {/* Site picker (if multiple sites) */}
      {sites.length > 1 && step === 1 && (
        <div className="px-4 pt-4">
          <p className="text-xs font-semibold text-slate-400 mb-2">Site</p>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {sites.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSiteId(s.id)}
                className={cn(
                  "shrink-0 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors",
                  selectedSiteId === s.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "border-slate-200 text-slate-600 bg-white"
                )}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step content */}
      <div
        key={step}
        className={cn(
          "flex-1 overflow-y-auto px-4 py-5",
          dir === "forward" ? "animate-step-forward" : "animate-step-back"
        )}
      >
        {/* ── STEP 1: Who + Quantity + Date ── */}
        {step === 1 && (
          <div className="space-y-6">
            {/* Resource type */}
            <div className="grid grid-cols-2 gap-3">
              {RESOURCE_TILES.map(({ type, emoji, label, hint }) => (
                <button
                  key={type}
                  onClick={() => set("resourceType", type)}
                  className={cn(
                    "relative flex flex-col items-center gap-2 py-5 px-3 rounded-2xl border-2 transition-all",
                    form.resourceType === type
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-slate-200 bg-white"
                  )}
                >
                  <span className="text-3xl leading-none">{emoji}</span>
                  <div className="text-center">
                    <p className={cn("text-sm font-bold", form.resourceType === type ? "text-indigo-700" : "text-slate-800")}>
                      {label}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{hint}</p>
                  </div>
                  {form.resourceType === type && (
                    <div className="absolute top-2 right-2 w-5 h-5 bg-indigo-500 rounded-full flex items-center justify-center">
                      <svg width="10" height="10" viewBox="0 0 12 10" fill="none">
                        <path d="M1 5l3.5 3.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Quantity */}
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-3">How many people?</p>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => set("quantity", Math.max(1, form.quantity - 1))}
                  className="w-12 h-12 rounded-full border-2 border-slate-200 flex items-center justify-center text-2xl font-light text-slate-600 active:bg-slate-100 transition-colors"
                >
                  −
                </button>
                <span className="text-4xl font-bold text-slate-900 w-10 text-center">{form.quantity}</span>
                <button
                  onClick={() => set("quantity", Math.min(8, form.quantity + 1))}
                  className="w-12 h-12 rounded-full border-2 border-indigo-500 bg-indigo-50 flex items-center justify-center text-2xl font-light text-indigo-600 active:bg-indigo-100 transition-colors"
                >
                  +
                </button>
                <span className="text-sm text-slate-500 ml-1">
                  {form.quantity === 1 ? "person" : "people"}
                </span>
              </div>
            </div>

            {/* Date */}
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-3">For which day?</p>
              <div className="flex gap-2">
                {[
                  { val: todayISO(), label: "Today" },
                  { val: tomorrowISO(), label: "Tomorrow" },
                ].map(({ val, label }) => (
                  <button
                    key={val}
                    onClick={() => set("dateRequired", val)}
                    className={cn(
                      "flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all",
                      form.dateRequired === val
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-600"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 2: Time ── */}
        {step === 2 && (
          <div className="space-y-6">
            {/* Live preview */}
            <div className="flex items-center gap-2 bg-indigo-50 rounded-xl px-4 py-3">
              <Clock className="h-4 w-4 text-indigo-500 shrink-0" />
              <p className="text-sm font-semibold text-indigo-700">{timeSlot}</p>
            </div>

            {/* Quick picks */}
            {!form.useCustomTime ? (
              <>
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-3">Quick select</p>
                  <div className="space-y-2">
                    {QUICK_SLOTS.map((q) => (
                      <button
                        key={q.label}
                        onClick={() => set("quickSlot", q.label)}
                        className={cn(
                          "w-full flex items-center justify-between px-4 py-3.5 rounded-xl border-2 transition-all",
                          form.quickSlot === q.label
                            ? "border-indigo-500 bg-indigo-50"
                            : "border-slate-200 bg-white"
                        )}
                      >
                        <span className={cn(
                          "text-sm font-semibold",
                          form.quickSlot === q.label ? "text-indigo-700" : "text-slate-800"
                        )}>
                          {q.label}
                        </span>
                        <span className="text-xs text-slate-400">{q.start} – {q.end}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => set("useCustomTime", true)}
                  className="w-full text-center text-sm text-indigo-600 font-semibold py-2"
                >
                  Set specific hours →
                </button>
              </>
            ) : (
              <>
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-3">Start time</p>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                    {START_TIMES.map((t) => (
                      <button
                        key={t}
                        onClick={() => set("startTime", t)}
                        className={cn(
                          "shrink-0 px-3.5 py-2 rounded-xl border-2 text-sm font-semibold transition-all",
                          form.startTime === t
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-600"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-3">End time</p>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                    {END_TIMES.map((t) => (
                      <button
                        key={t}
                        onClick={() => set("endTime", t)}
                        className={cn(
                          "shrink-0 px-3.5 py-2 rounded-xl border-2 text-sm font-semibold transition-all",
                          form.endTime === t
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-600"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => set("useCustomTime", false)}
                  className="w-full text-center text-sm text-slate-400 font-medium py-1"
                >
                  ← Back to quick picks
                </button>
              </>
            )}
          </div>
        )}

        {/* ── STEP 3: Work + Urgency ── */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-3">What needs to be done?</p>
              <textarea
                autoFocus
                rows={5}
                required
                placeholder="e.g. Testing + keypad programming in the living room and master bedroom"
                value={form.workDescription}
                onChange={(e) => set("workDescription", e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-200 focus:border-indigo-400 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none transition-colors resize-none leading-relaxed"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400 mb-3">How urgent?</p>
              <div className="flex gap-2">
                {(["Normal", "Important", "Critical"] as Urgency[]).map((u) => {
                  const cfg = URGENCY_CONFIG[u];
                  const selected = form.urgency === u;
                  return (
                    <button
                      key={u}
                      onClick={() => set("urgency", u)}
                      className={cn(
                        "flex-1 py-3 rounded-xl border-2 text-sm font-bold transition-all",
                        selected
                          ? `border-current ${cfg.bg} ${cfg.color}`
                          : "border-slate-200 bg-white text-slate-500"
                      )}
                    >
                      {u}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400 mb-2">Any notes? (optional)</p>
              <input
                type="text"
                placeholder="Dependency, access requirement..."
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-200 focus:border-indigo-400 rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors"
              />
            </div>

            {/* Summary */}
            <div className="bg-slate-50 rounded-xl p-3.5 space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Summary</p>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Type</span>
                <span className="font-semibold text-slate-800">
                  {RESOURCE_TYPE_CONFIG[form.resourceType].icon} {form.resourceType} ×{form.quantity}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Time</span>
                <span className="font-semibold text-slate-800">{getTimeSlot()}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Date</span>
                <span className="font-semibold text-slate-800">
                  {form.dateRequired === todayISO() ? "Today" : "Tomorrow"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer nav */}
      <div className="px-4 pb-6 pt-3 border-t border-slate-100 flex gap-3">
        {step > 1 && (
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 px-4 py-3.5 rounded-xl border-2 border-slate-200 active:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        )}

        {step < 3 ? (
          <button
            onClick={onNext}
            className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold py-3.5 rounded-xl transition-colors"
          >
            Next
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={onSubmit}
            className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-bold py-3.5 rounded-xl transition-colors"
          >
            <Zap className="h-4 w-4" />
            Send to PM
          </button>
        )}
      </div>
    </div>
  );
}
