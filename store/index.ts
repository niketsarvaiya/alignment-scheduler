"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  User, Site, Resource, AlignmentRequest, FinalAlignment, Notification,
  RequestStatus, AlignmentStatus, AvailabilityStatus, AssignedResource,
} from "@/lib/types";
import {
  MOCK_USERS, MOCK_SITES, MOCK_RESOURCES, MOCK_REQUESTS,
  MOCK_ALIGNMENTS, YESTERDAY_ALIGNMENTS, MOCK_NOTIFICATIONS,
} from "@/lib/mock-data";

interface AppState {
  // Auth (simple role switcher for demo)
  currentUserId: string;
  setCurrentUser: (id: string) => void;

  // Data
  users: User[];
  sites: Site[];
  resources: Resource[];
  requests: AlignmentRequest[];
  alignments: FinalAlignment[];
  yesterdayAlignments: FinalAlignment[];
  notifications: Notification[];

  // Request actions
  submitRequest: (req: Omit<AlignmentRequest, "id" | "submittedAt" | "status">) => void;
  updateRequestStatus: (id: string, status: RequestStatus, pmRemarks?: string) => void;

  // Alignment actions
  createAlignment: (alignment: Omit<FinalAlignment, "id" | "status">) => void;
  publishAlignment: (id: string) => void;
  assignResourceToAlignment: (alignmentId: string, assignment: AssignedResource) => void;
  updateAlignmentStatus: (id: string, status: AlignmentStatus) => void;
  updateResourceAvailability: (resourceId: string, status: AvailabilityStatus, siteId?: string, slot?: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  addNotification: (n: Omit<Notification, "id" | "createdAt">) => void;

  // Helpers
  getSitesForSS: (ssId: string) => Site[];
  getSitesForPM: (pmId: string) => Site[];
  getRequestsForPM: (pmId: string) => AlignmentRequest[];
  getYesterdayAlignmentForSite: (siteId: string) => FinalAlignment | undefined;
  getResourceById: (id: string) => Resource | undefined;
  getUserById: (id: string) => User | undefined;
  getSiteById: (id: string) => Site | undefined;
  getUnreadCount: (userId: string) => number;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUserId: "u4", // default to SS view
      setCurrentUser: (id) => set({ currentUserId: id }),

      users: MOCK_USERS,
      sites: MOCK_SITES,
      resources: MOCK_RESOURCES,
      requests: MOCK_REQUESTS,
      alignments: MOCK_ALIGNMENTS,
      yesterdayAlignments: YESTERDAY_ALIGNMENTS,
      notifications: MOCK_NOTIFICATIONS,

      submitRequest: (reqData) => {
        const req: AlignmentRequest = {
          ...reqData,
          id: `req_${Date.now()}`,
          status: "Submitted",
          submittedAt: new Date().toISOString(),
        };
        set((s) => ({ requests: [req, ...s.requests] }));
        // Notify PM
        const site = get().getSiteById(reqData.siteId);
        get().addNotification({
          userId: reqData.pmId,
          message: `New ${reqData.urgency} request from ${site?.name ?? "a site"} — ${reqData.resourceType} needed.`,
          type: reqData.urgency === "Critical" ? "alert" : "info",
          isRead: false,
        });
      },

      updateRequestStatus: (id, status, pmRemarks) => {
        set((s) => ({
          requests: s.requests.map((r) =>
            r.id === id
              ? { ...r, status, pmRemarks: pmRemarks ?? r.pmRemarks, decisionAt: new Date().toISOString() }
              : r
          ),
        }));
        const req = get().requests.find((r) => r.id === id);
        if (req) {
          get().addNotification({
            userId: req.ssId,
            message:
              status === "Approved"
                ? `Your request for ${get().getSiteById(req.siteId)?.name} has been approved.`
                : status === "Rejected"
                ? `Your request for ${get().getSiteById(req.siteId)?.name} was rejected. ${pmRemarks ?? ""}`
                : `Your request for ${get().getSiteById(req.siteId)?.name} status: ${status}.`,
            type: status === "Approved" ? "success" : status === "Rejected" ? "warning" : "info",
            isRead: false,
          });
        }
      },

      createAlignment: (data) => {
        const al: FinalAlignment = {
          ...data,
          id: `al_${Date.now()}`,
          status: "Planned",
        };
        set((s) => ({ alignments: [al, ...s.alignments] }));
      },

      publishAlignment: (id) => {
        set((s) => ({
          alignments: s.alignments.map((a) =>
            a.id === id ? { ...a, status: "Published", publishedAt: new Date().toISOString() } : a
          ),
        }));
        const al = get().alignments.find((a) => a.id === id);
        if (al) {
          // Notify SS
          get().addNotification({
            userId: al.ssId,
            message: `Final alignment published for ${get().getSiteById(al.siteId)?.name}.`,
            type: "success",
            isRead: false,
          });
          // Notify each resource
          al.assignedResources.forEach((ar) => {
            const res = get().getResourceById(ar.resourceId);
            if (res) {
              get().addNotification({
                userId: ar.resourceId,
                message: `You are aligned to ${get().getSiteById(al.siteId)?.name} — ${ar.timeSlot}. Work: ${al.workDescription}`,
                type: "info",
                isRead: false,
              });
            }
          });
        }
      },

      assignResourceToAlignment: (alignmentId, assignment) => {
        set((s) => ({
          alignments: s.alignments.map((a) =>
            a.id === alignmentId
              ? {
                  ...a,
                  assignedResources: [
                    ...a.assignedResources.filter((r) => r.resourceId !== assignment.resourceId),
                    assignment,
                  ],
                }
              : a
          ),
        }));
      },

      updateAlignmentStatus: (id, status) => {
        set((s) => ({
          alignments: s.alignments.map((a) => (a.id === id ? { ...a, status } : a)),
        }));
      },

      updateResourceAvailability: (resourceId, status, siteId, slot) => {
        set((s) => ({
          resources: s.resources.map((r) =>
            r.id === resourceId
              ? { ...r, availability: status, currentSiteId: siteId, currentTimeSlot: slot }
              : r
          ),
        }));
      },

      markNotificationRead: (id) => {
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        }));
      },

      addNotification: (n) => {
        const notif: Notification = { ...n, id: `n_${Date.now()}`, createdAt: new Date().toISOString() };
        set((s) => ({ notifications: [notif, ...s.notifications] }));
      },

      getSitesForSS: (ssId) => get().sites.filter((s) => s.ssId === ssId),
      getSitesForPM: (pmId) => get().sites.filter((s) => s.pmId === pmId),
      getRequestsForPM: (pmId) => get().requests.filter((r) => r.pmId === pmId),
      getYesterdayAlignmentForSite: (siteId) =>
        get().yesterdayAlignments.find((a) => a.siteId === siteId),
      getResourceById: (id) => get().resources.find((r) => r.id === id),
      getUserById: (id) => get().users.find((u) => u.id === id),
      getSiteById: (id) => get().sites.find((s) => s.id === id),
      getUnreadCount: (userId) =>
        get().notifications.filter((n) => n.userId === userId && !n.isRead).length,
    }),
    { name: "alignment-store" }
  )
);
