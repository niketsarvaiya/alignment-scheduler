"use client";
import { useState } from "react";
import { useStore } from "@/store";
import { AppShell } from "@/components/shared/app-shell";
import { Card, CardSection } from "@/components/ui/card";
import { Badge, StatusDot } from "@/components/ui/badge";
import {
  cn, formatDate, REQUEST_STATUS_CONFIG, URGENCY_CONFIG, RESOURCE_TYPE_CONFIG,
} from "@/lib/utils";
import { Search } from "lucide-react";

export default function HistoryPage() {
  const { requests, alignments, yesterdayAlignments, getSiteById, getUserById, getResourceById, sites, users } = useStore();
  const [search, setSearch] = useState("");
  const [filterSite, setFilterSite] = useState("all");
  const [filterSS, setFilterSS] = useState("all");

  const ssList = users.filter((u) => u.role === "ss");
  const allAlignments = [...alignments, ...yesterdayAlignments];

  const filteredRequests = requests.filter((r) => {
    const site = getSiteById(r.siteId);
    const ss = getUserById(r.ssId);
    const matchSearch = !search ||
      site?.name.toLowerCase().includes(search.toLowerCase()) ||
      ss?.name.toLowerCase().includes(search.toLowerCase()) ||
      r.workDescription.toLowerCase().includes(search.toLowerCase());
    const matchSite = filterSite === "all" || r.siteId === filterSite;
    const matchSS = filterSS === "all" || r.ssId === filterSS;
    return matchSearch && matchSite && matchSS;
  });

  const filteredAlignments = allAlignments.filter((a) => {
    const site = getSiteById(a.siteId);
    const matchSearch = !search ||
      site?.name.toLowerCase().includes(search.toLowerCase()) ||
      a.workDescription.toLowerCase().includes(search.toLowerCase());
    const matchSite = filterSite === "all" || a.siteId === filterSite;
    return matchSearch && matchSite;
  });

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">History</h1>
          <p className="text-sm text-slate-500">All requests and alignments</p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by site, SS, or work…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-2xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>

        {/* Filters */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <select
            value={filterSite}
            onChange={(e) => setFilterSite(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm text-slate-700 bg-white focus:outline-none"
          >
            <option value="all">All Sites</option>
            {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select
            value={filterSS}
            onChange={(e) => setFilterSS(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm text-slate-700 bg-white focus:outline-none"
          >
            <option value="all">All SS</option>
            {ssList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        {/* Past Alignments */}
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3 px-1">
            Alignments ({filteredAlignments.length})
          </p>
          <div className="space-y-2">
            {filteredAlignments.length === 0 ? (
              <Card><CardSection className="text-center text-slate-400 text-sm py-6">No alignments found</CardSection></Card>
            ) : (
              filteredAlignments.map((al) => {
                const site = getSiteById(al.siteId);
                const ss = getUserById(al.ssId);
                return (
                  <Card key={al.id}>
                    <CardSection className="py-3">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <p className="font-semibold text-slate-900 text-sm">{site?.name}</p>
                          <p className="text-xs text-slate-500">SS: {ss?.name} · {formatDate(al.date)}</p>
                        </div>
                        <Badge className={cn(
                          al.status === "Published" || al.status === "Completed"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        )}>
                          {al.status}
                        </Badge>
                      </div>
                      <div className="space-y-1 mb-2">
                        {al.assignedResources.map((ar, i) => {
                          const res = getResourceById(ar.resourceId);
                          const rCfg = RESOURCE_TYPE_CONFIG[ar.role];
                          return (
                            <p key={i} className="text-xs text-slate-600">
                              {rCfg.icon} {res?.name ?? ar.resourceId} · {ar.timeSlot}
                            </p>
                          );
                        })}
                      </div>
                      <p className="text-xs text-slate-500 italic">{al.workDescription}</p>
                    </CardSection>
                  </Card>
                );
              })
            )}
          </div>
        </div>

        {/* Request log */}
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3 px-1">
            Request Log ({filteredRequests.length})
          </p>
          <div className="space-y-2">
            {filteredRequests.length === 0 ? (
              <Card><CardSection className="text-center text-slate-400 text-sm py-6">No requests found</CardSection></Card>
            ) : (
              filteredRequests.map((req) => {
                const site = getSiteById(req.siteId);
                const ss = getUserById(req.ssId);
                const pm = getUserById(req.pmId);
                const sCfg = REQUEST_STATUS_CONFIG[req.status];
                const uCfg = URGENCY_CONFIG[req.urgency];
                const rCfg = RESOURCE_TYPE_CONFIG[req.resourceType];
                return (
                  <Card key={req.id}>
                    <CardSection className="py-3">
                      <div className="flex items-start gap-3">
                        <span className="text-xl mt-0.5">{rCfg.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <p className="font-semibold text-slate-900 text-sm">{site?.name}</p>
                            <Badge className={cn(sCfg.bg, sCfg.color, "text-xs")}>
                              <StatusDot className={sCfg.dot} />
                              {req.status}
                            </Badge>
                            <Badge className={cn(uCfg.bg, uCfg.color, "text-xs")}>{req.urgency}</Badge>
                          </div>
                          <p className="text-xs text-slate-500 mb-1">
                            SS: {ss?.name} · PM: {pm?.name}
                          </p>
                          <p className="text-xs text-slate-600">{req.resourceType} ×{req.quantity} · {req.timeRequirement}</p>
                          <p className="text-xs text-slate-500 mt-1 italic">{req.workDescription}</p>
                          {req.pmRemarks && (
                            <p className="text-xs text-amber-700 mt-1">PM: &quot;{req.pmRemarks}&quot;</p>
                          )}
                          {req.submittedAt && (
                            <p className="text-[11px] text-slate-400 mt-1">{formatDate(req.submittedAt)}</p>
                          )}
                        </div>
                      </div>
                    </CardSection>
                  </Card>
                );
              })
            )}
          </div>
        </div>

        <div className="h-24" />
      </div>
    </AppShell>
  );
}
