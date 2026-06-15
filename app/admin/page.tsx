"use client";
import { useStore } from "@/store";
import { AppShell } from "@/components/shared/app-shell";
import { Card, CardSection } from "@/components/ui/card";
import { Badge, StatusDot } from "@/components/ui/badge";
import {
  cn, formatDate, URGENCY_CONFIG, REQUEST_STATUS_CONFIG,
  RESOURCE_TYPE_CONFIG, AVAILABILITY_CONFIG,
} from "@/lib/utils";
import {
  BarChart3, Users, AlertTriangle, CheckCircle2,
  XCircle, TrendingUp, Clock,
} from "lucide-react";

export default function AdminPage() {
  const {
    requests, alignments, resources, sites, users,
    getSiteById, getUserById,
  } = useStore();

  // Analytics
  const total = requests.length;
  const approved = requests.filter((r) => r.status === "Approved" || r.status === "Published").length;
  const rejected = requests.filter((r) => r.status === "Rejected").length;
  const critical = requests.filter((r) => r.urgency === "Critical").length;
  const pending = requests.filter((r) => r.status === "Submitted" || r.status === "Under Review").length;
  const published = alignments.filter((a) => a.status === "Published").length;

  const freeCount = resources.filter((r) => r.availability === "Free").length;
  const assignedCount = resources.filter((r) => r.availability === "Assigned").length;
  const leaveCount = resources.filter((r) => r.isOnLeave).length;

  // By resource type
  const byType = (["Technician", "Installer", "Programmer", "QCT"] as const).map((t) => ({
    type: t,
    total: resources.filter((r) => r.resourceType === t).length,
    free: resources.filter((r) => r.resourceType === t && r.availability === "Free").length,
    assigned: resources.filter((r) => r.resourceType === t && r.availability === "Assigned").length,
  }));

  // Site-wise request count
  const siteStats = sites.map((s) => ({
    site: s,
    requests: requests.filter((r) => r.siteId === s.id).length,
    critical: requests.filter((r) => r.siteId === s.id && r.urgency === "Critical").length,
  })).sort((a, b) => b.requests - a.requests);

  // PM load
  const pms = users.filter((u) => u.role === "pm");
  const pmStats = pms.map((pm) => ({
    pm,
    requests: requests.filter((r) => r.pmId === pm.id).length,
    alignments: alignments.filter((a) => a.pmId === pm.id).length,
  }));

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Admin Overview</h1>
          <p className="text-sm text-slate-500">{formatDate(new Date().toISOString())} · All PMs & Sites</p>
        </div>

        {/* KPI grid */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total Requests", value: total, icon: BarChart3, color: "text-indigo-600", bg: "bg-indigo-50" },
            { label: "Pending", value: pending, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Critical", value: critical, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50" },
            { label: "Approved", value: approved, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
            { label: "Rejected", value: rejected, icon: XCircle, color: "text-slate-500", bg: "bg-slate-100" },
            { label: "Published", value: published, icon: TrendingUp, color: "text-teal-600", bg: "bg-teal-50" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label}>
              <CardSection className="py-3 text-center">
                <div className={cn("w-8 h-8 rounded-xl mx-auto mb-2 flex items-center justify-center", bg)}>
                  <Icon className={cn("h-4 w-4", color)} />
                </div>
                <p className="text-2xl font-bold text-slate-900">{value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </CardSection>
            </Card>
          ))}
        </div>

        {/* Manpower utilization */}
        <Card>
          <CardSection>
            <div className="flex items-center gap-2 mb-3">
              <Users className="h-4 w-4 text-slate-500" />
              <p className="font-semibold text-slate-800 text-sm">Manpower Utilization</p>
            </div>
            <div className="flex gap-3 mb-4">
              <div className="flex-1 bg-emerald-50 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-emerald-700">{freeCount}</p>
                <p className="text-xs text-emerald-600 mt-0.5">Free</p>
              </div>
              <div className="flex-1 bg-blue-50 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-blue-700">{assignedCount}</p>
                <p className="text-xs text-blue-600 mt-0.5">Assigned</p>
              </div>
              <div className="flex-1 bg-slate-100 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-slate-600">{leaveCount}</p>
                <p className="text-xs text-slate-500 mt-0.5">On Leave</p>
              </div>
            </div>

            <div className="space-y-2">
              {byType.map(({ type, total, free, assigned }) => {
                const cfg = RESOURCE_TYPE_CONFIG[type];
                const pct = total > 0 ? Math.round((assigned / total) * 100) : 0;
                return (
                  <div key={type}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-slate-700 flex items-center gap-1.5">
                        <span>{cfg.icon}</span> {type}
                      </span>
                      <span className="text-xs text-slate-500">{assigned}/{total} assigned</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardSection>
        </Card>

        {/* Site-wise requests */}
        <Card>
          <CardSection>
            <p className="font-semibold text-slate-800 text-sm mb-3">Site-wise Request Load</p>
            <div className="space-y-2">
              {siteStats.map(({ site, requests: reqCount, critical: critCount }) => (
                <div key={site.id} className="flex items-center gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">{site.name}</p>
                    <p className="text-xs text-slate-500">{site.location} · {site.stage}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {critCount > 0 && (
                      <Badge className="bg-red-100 text-red-700 text-xs">
                        <AlertTriangle className="h-3 w-3" />
                        {critCount}
                      </Badge>
                    )}
                    <Badge className="bg-slate-100 text-slate-600 text-xs">
                      {reqCount} reqs
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardSection>
        </Card>

        {/* PM load */}
        <Card>
          <CardSection>
            <p className="font-semibold text-slate-800 text-sm mb-3">PM Workload</p>
            <div className="space-y-3">
              {pmStats.map(({ pm, requests: reqCount, alignments: alCount }) => (
                <div key={pm.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{pm.name}</p>
                    <p className="text-xs text-slate-500">{reqCount} requests · {alCount} alignments</p>
                  </div>
                  <div className="h-8 w-24 bg-slate-100 rounded-xl overflow-hidden relative">
                    <div
                      className="h-full bg-indigo-400 rounded-xl"
                      style={{ width: `${Math.min((reqCount / (total || 1)) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardSection>
        </Card>

        {/* Recent requests feed */}
        <Card>
          <CardSection>
            <p className="font-semibold text-slate-800 text-sm mb-3">Recent Requests</p>
            <div className="space-y-2">
              {requests.slice(0, 8).map((req) => {
                const site = getSiteById(req.siteId);
                const ss = getUserById(req.ssId);
                const sCfg = REQUEST_STATUS_CONFIG[req.status];
                const uCfg = URGENCY_CONFIG[req.urgency];
                const rCfg = RESOURCE_TYPE_CONFIG[req.resourceType];
                return (
                  <div key={req.id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                    <span className="text-base">{rCfg.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{site?.name}</p>
                      <p className="text-xs text-slate-500">{ss?.name} · {req.resourceType} ×{req.quantity}</p>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <Badge className={cn(uCfg.bg, uCfg.color, "text-xs")}>{req.urgency}</Badge>
                      <Badge className={cn(sCfg.bg, sCfg.color, "text-xs")}>
                        <StatusDot className={sCfg.dot} />
                        {req.status}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardSection>
        </Card>

        <div className="h-24" />
      </div>
    </AppShell>
  );
}
