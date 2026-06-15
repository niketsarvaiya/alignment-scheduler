// ─── Enums ────────────────────────────────────────────────────────────────────

export type UserRole = "ss" | "pm" | "admin" | "resource";

export type ResourceType = "Technician" | "Installer" | "Programmer" | "QCT";

export type TimeRequirement = "Full Day" | "Half Day" | "Custom";

export type Urgency = "Normal" | "Important" | "Critical";

export type RequestStatus =
  | "Draft"
  | "Submitted"
  | "Under Review"
  | "Approved"
  | "Modified"
  | "Rejected"
  | "Published"
  | "Cancelled";

export type AlignmentStatus =
  | "Planned"
  | "Published"
  | "In Progress"
  | "Completed"
  | "Cancelled";

export type AvailabilityStatus =
  | "Free"
  | "Assigned"
  | "Half Day Available"
  | "Leave"
  | "Not Available";

// ─── Entities ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  role: UserRole;
  phone: string;
  isActive: boolean;
  skills: string[];
  reportingPmId?: string;
}

export interface Site {
  id: string;
  name: string;
  clientName: string;
  pmId: string;
  ssId: string;
  stage: string;
  isActive: boolean;
  location: string;
}

export interface Resource {
  id: string;
  name: string;
  resourceType: ResourceType;
  skills: string[];
  availability: AvailabilityStatus;
  currentSiteId?: string;
  currentTimeSlot?: string;
  isOnLeave: boolean;
  isActive: boolean;
}

export interface AlignmentRequest {
  id: string;
  siteId: string;
  ssId: string;
  pmId: string;
  dateRequired: string; // ISO date string
  resourceType: ResourceType;
  quantity: number;
  timeRequirement: TimeRequirement;
  customTimeSlot?: string;
  workDescription: string;
  urgency: Urgency;
  notes?: string;
  status: RequestStatus;
  pmRemarks?: string;
  submittedAt?: string;
  decisionAt?: string;
  isRepeatFromYesterday?: boolean;
}

export interface AssignedResource {
  resourceId: string;
  timeSlot: string;
  role: ResourceType;
}

export interface FinalAlignment {
  id: string;
  date: string;
  siteId: string;
  ssId: string;
  pmId: string;
  assignedResources: AssignedResource[];
  workDescription: string;
  status: AlignmentStatus;
  publishedAt?: string;
  requestId?: string;
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: "info" | "success" | "warning" | "alert";
  isRead: boolean;
  createdAt: string;
}
