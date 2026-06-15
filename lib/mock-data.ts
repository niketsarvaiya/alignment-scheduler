import type {
  User, Site, Resource, AlignmentRequest, FinalAlignment, Notification
} from "./types";

export const MOCK_USERS: User[] = [
  { id: "u1", name: "Niket Sarvaiya", role: "admin", phone: "9876543210", isActive: true, skills: [] },
  { id: "u2", name: "Rohan Mehta", role: "pm", phone: "9876543211", isActive: true, skills: [], reportingPmId: undefined },
  { id: "u3", name: "Priya Nair", role: "pm", phone: "9876543212", isActive: true, skills: [] },
  { id: "u4", name: "Amit Shah", role: "ss", phone: "9876543213", isActive: true, skills: [], reportingPmId: "u2" },
  { id: "u5", name: "Sagar Patil", role: "ss", phone: "9876543214", isActive: true, skills: [], reportingPmId: "u2" },
  { id: "u6", name: "Kavya Desai", role: "ss", phone: "9876543215", isActive: true, skills: [], reportingPmId: "u3" },
];

export const MOCK_SITES: Site[] = [
  { id: "s1", name: "XYZ Residence", clientName: "Mr. Khanna", pmId: "u2", ssId: "u4", stage: "Testing", isActive: true, location: "Worli" },
  { id: "s2", name: "ABC Villa", clientName: "Mrs. Mehta", pmId: "u2", ssId: "u5", stage: "Snagging", isActive: true, location: "Juhu" },
  { id: "s3", name: "Sunshine Tower 14B", clientName: "Mr. Joshi", pmId: "u3", ssId: "u6", stage: "Installation", isActive: true, location: "Bandra" },
  { id: "s4", name: "Sea View Penthouse", clientName: "Ms. Roy", pmId: "u2", ssId: "u4", stage: "Programming", isActive: true, location: "Marine Drive" },
];

export const MOCK_RESOURCES: Resource[] = [
  { id: "r1", name: "Ramesh Kumar", resourceType: "Technician", skills: ["Lighting", "HVAC"], availability: "Free", isOnLeave: false, isActive: true },
  { id: "r2", name: "Farhan Shaikh", resourceType: "Programmer", skills: ["Crestron", "Lutron"], availability: "Assigned", currentSiteId: "s1", currentTimeSlot: "9 AM – 1 PM", isOnLeave: false, isActive: true },
  { id: "r3", name: "Deepak Yadav", resourceType: "Installer", skills: ["Cable Pulling", "Racks"], availability: "Free", isOnLeave: false, isActive: true },
  { id: "r4", name: "QCT Team A", resourceType: "QCT", skills: ["Snagging", "Commissioning"], availability: "Half Day Available", currentSiteId: "s2", currentTimeSlot: "9 AM – 1 PM", isOnLeave: false, isActive: true },
  { id: "r5", name: "Suresh Verma", resourceType: "Technician", skills: ["Lighting", "Sensors"], availability: "Leave", isOnLeave: true, isActive: true },
  { id: "r6", name: "Anil Tiwari", resourceType: "Installer", skills: ["Cable Pulling"], availability: "Free", isOnLeave: false, isActive: true },
  { id: "r7", name: "Yusuf Khan", resourceType: "Programmer", skills: ["Savant", "AMX"], availability: "Free", isOnLeave: false, isActive: true },
  { id: "r8", name: "QCT Team B", resourceType: "QCT", skills: ["Commissioning"], availability: "Free", isOnLeave: false, isActive: true },
];

const today = new Date().toISOString().split("T")[0];

export const MOCK_REQUESTS: AlignmentRequest[] = [
  {
    id: "req1",
    siteId: "s1",
    ssId: "u4",
    pmId: "u2",
    dateRequired: today,
    resourceType: "Programmer",
    quantity: 1,
    timeRequirement: "Full Day",
    workDescription: "Keypad programming — Drawing Room & Master Bedroom",
    urgency: "Critical",
    status: "Submitted",
    submittedAt: new Date().toISOString(),
    isRepeatFromYesterday: false,
  },
  {
    id: "req2",
    siteId: "s2",
    ssId: "u5",
    pmId: "u2",
    dateRequired: today,
    resourceType: "QCT",
    quantity: 1,
    timeRequirement: "Half Day",
    customTimeSlot: "11 AM – 2 PM",
    workDescription: "Final snag check before client handover",
    urgency: "Important",
    status: "Under Review",
    submittedAt: new Date().toISOString(),
    isRepeatFromYesterday: false,
  },
  {
    id: "req3",
    siteId: "s3",
    ssId: "u6",
    pmId: "u3",
    dateRequired: today,
    resourceType: "Installer",
    quantity: 2,
    timeRequirement: "Full Day",
    workDescription: "Cable pulling — Floors 3 & 4",
    urgency: "Normal",
    status: "Approved",
    submittedAt: new Date().toISOString(),
    decisionAt: new Date().toISOString(),
    isRepeatFromYesterday: true,
  },
];

export const MOCK_ALIGNMENTS: FinalAlignment[] = [
  {
    id: "al1",
    date: today,
    siteId: "s2",
    ssId: "u5",
    pmId: "u2",
    assignedResources: [
      { resourceId: "r4", timeSlot: "11 AM – 2 PM", role: "QCT" },
    ],
    workDescription: "Final snag check before client handover",
    status: "Published",
    publishedAt: new Date().toISOString(),
    requestId: "req2",
  },
];

// Yesterday's alignment — used as reference for SS
export const YESTERDAY_ALIGNMENTS: FinalAlignment[] = [
  {
    id: "yal1",
    date: new Date(Date.now() - 86400000).toISOString().split("T")[0],
    siteId: "s1",
    ssId: "u4",
    pmId: "u2",
    assignedResources: [
      { resourceId: "r1", timeSlot: "Full Day", role: "Technician" },
      { resourceId: "r2", timeSlot: "Full Day", role: "Programmer" },
    ],
    workDescription: "Testing + keypad programming",
    status: "Completed",
  },
  {
    id: "yal2",
    date: new Date(Date.now() - 86400000).toISOString().split("T")[0],
    siteId: "s2",
    ssId: "u5",
    pmId: "u2",
    assignedResources: [
      { resourceId: "r4", timeSlot: "11 AM – 2 PM", role: "QCT" },
    ],
    workDescription: "Snag walkthrough",
    status: "Completed",
  },
  {
    id: "yal3",
    date: new Date(Date.now() - 86400000).toISOString().split("T")[0],
    siteId: "s3",
    ssId: "u6",
    pmId: "u3",
    assignedResources: [
      { resourceId: "r3", timeSlot: "Full Day", role: "Installer" },
      { resourceId: "r6", timeSlot: "Full Day", role: "Installer" },
    ],
    workDescription: "Cable pulling Floor 2",
    status: "Completed",
  },
];

export const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: "n1",
    userId: "u4",
    message: "Your request for XYZ Residence has been approved. Farhan will be there full day.",
    type: "success",
    isRead: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: "n2",
    userId: "u2",
    message: "All SS requests submitted. Ready to publish alignment for today.",
    type: "info",
    isRead: false,
    createdAt: new Date().toISOString(),
  },
];
