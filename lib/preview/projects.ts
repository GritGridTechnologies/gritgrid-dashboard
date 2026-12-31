import type { Milestone, Project, ProjectStatus } from "@/lib/domain/types";

type Row = {
  id: string;
  code: string;
  name: string;
  client: string;
  status: ProjectStatus;
  ownerId: string;
  ownerName: string;
  progress: number;
  startDate: string;
  targetDate: string;
  description: string;
  milestones: [string, string, Milestone["status"]][];
};

const ROWS: Row[] = [
  {
    id: "prj_001",
    code: "GR-2401",
    name: "GritGrid Ops Command Centre",
    client: "Internal",
    status: "active",
    ownerId: "emp_011",
    ownerName: "Vikram Rao",
    progress: 68,
    startDate: "2026-09-01",
    targetDate: "2027-02-27",
    description:
      "Consolidated operations dashboard for workforce, customer messaging, delivery and governance across GritGrid.",
    milestones: [
      ["Discovery and module inventory", "2026-09-25", "done"],
      ["Core workspace and navigation", "2026-10-30", "done"],
      ["Backend API integration pass", "2026-12-18", "in_progress"],
      ["Approvals and audit workflows", "2027-01-22", "pending"],
      ["UAT and rollout", "2027-02-19", "pending"],
    ],
  },
  {
    id: "prj_002",
    code: "GR-2402",
    name: "Lumina Retail Store Rollout",
    client: "Lumina Retail",
    status: "active",
    ownerId: "emp_013",
    ownerName: "Dev Malhotra",
    progress: 54,
    startDate: "2026-10-12",
    targetDate: "2027-01-29",
    description:
      "Store operations workspace for 12 retail locations covering attendance, task lists and WhatsApp notifications.",
    milestones: [
      ["Store master data import", "2026-10-30", "done"],
      ["Pilot at 3 stores", "2026-11-27", "done"],
      ["Manager training", "2026-12-19", "in_progress"],
      ["Full rollout — 12 stores", "2027-01-22", "pending"],
    ],
  },
  {
    id: "prj_003",
    code: "GR-2403",
    name: "Nimbus Fleet Tracking Portal",
    client: "Nimbus Logistics",
    status: "at_risk",
    ownerId: "emp_011",
    ownerName: "Vikram Rao",
    progress: 37,
    startDate: "2026-10-01",
    targetDate: "2027-01-15",
    description:
      "Fleet visibility portal for dispatch updates and delivery notifications. Awaiting telematics vendor credentials.",
    milestones: [
      ["Requirements sign-off", "2026-10-20", "done"],
      ["Telematics vendor integration", "2026-12-05", "overdue"],
      ["Dispatch dashboard", "2026-12-27", "in_progress"],
      ["Pilot go-live", "2027-01-12", "pending"],
    ],
  },
  {
    id: "prj_004",
    code: "GR-2404",
    name: "Arka ERP Sync Connector",
    client: "Arka Industries",
    status: "planning",
    ownerId: "emp_009",
    ownerName: "Rahul Sinha",
    progress: 12,
    startDate: "2026-12-08",
    targetDate: "2027-03-05",
    description:
      "Scoped API connector to sync purchase orders between Arka's ERP and the GritGrid data layer.",
    milestones: [
      ["API scope agreement", "2026-12-20", "in_progress"],
      ["Sandbox connector", "2027-01-24", "pending"],
      ["Security review", "2027-02-14", "pending"],
      ["Production cutover", "2027-03-01", "pending"],
    ],
  },
  {
    id: "prj_005",
    code: "GR-2405",
    name: "Techie Orchestration v2",
    client: "Internal",
    status: "active",
    ownerId: "emp_003",
    ownerName: "Rohan Deshpande",
    progress: 61,
    startDate: "2026-08-18",
    targetDate: "2027-02-05",
    description:
      "Upgrade of the Techie automation runtime with retry policies, queue visibility and run timelines.",
    milestones: [
      ["Queue observability", "2026-09-30", "done"],
      ["Retry policy engine", "2026-11-14", "done"],
      ["Run timeline UI", "2026-12-26", "in_progress"],
      ["Failure alerting", "2027-01-28", "pending"],
    ],
  },
  {
    id: "prj_006",
    code: "GR-2396",
    name: "Crescent Applicant Portal",
    client: "Crescent Education Trust",
    status: "completed",
    ownerId: "emp_014",
    ownerName: "Kavya Reddy",
    progress: 100,
    startDate: "2026-05-11",
    targetDate: "2026-11-20",
    description:
      "Applicant intake and review portal with structured review stages and notification templates.",
    milestones: [
      ["Intake form and review flow", "2026-07-10", "done"],
      ["Reviewer workspace", "2026-09-04", "done"],
      ["Notification templates", "2026-10-16", "done"],
      ["Handover and acceptance", "2026-11-20", "done"],
    ],
  },
  {
    id: "prj_007",
    code: "GR-2399",
    name: "Pillai Facilities Service Desk",
    client: "Pillai Facilities",
    status: "on_hold",
    ownerId: "emp_012",
    ownerName: "Ishita Banerjee",
    progress: 22,
    startDate: "2026-11-03",
    targetDate: "2027-03-19",
    description:
      "Service desk for 3 sites with SLA tracking and WhatsApp status updates. On hold pending commercial review.",
    milestones: [
      ["Site survey", "2026-11-21", "done"],
      ["SLA model definition", "2026-12-12", "in_progress"],
      ["Service desk build", "2027-02-05", "pending"],
      ["Site onboarding", "2027-03-12", "pending"],
    ],
  },
  {
    id: "prj_008",
    code: "GR-2406",
    name: "Northline Attendance Pilot",
    client: "Northline Foods",
    status: "active",
    ownerId: "emp_010",
    ownerName: "Yash Thakur",
    progress: 45,
    startDate: "2026-11-24",
    targetDate: "2027-02-12",
    description:
      "Attendance and task tracking pilot for a 60-person distributed food production team.",
    milestones: [
      ["Shift rota import", "2026-12-05", "done"],
      ["Biometric device sync", "2026-12-22", "in_progress"],
      ["Supervisor dashboard", "2027-01-16", "pending"],
      ["Pilot review", "2027-02-05", "pending"],
    ],
  },
];

export function previewProjects(): Project[] {
  return ROWS.map((r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    client: r.client,
    status: r.status,
    ownerId: r.ownerId,
    ownerName: r.ownerName,
    progress: r.progress,
    startDate: new Date(`${r.startDate}T03:30:00.000Z`).toISOString(),
    targetDate: new Date(`${r.targetDate}T03:30:00.000Z`).toISOString(),
    description: r.description,
    milestones: r.milestones.map(([name, dueDate, status], i) => ({
      id: `${r.id}_ms_${i + 1}`,
      name,
      dueDate: new Date(`${dueDate}T03:30:00.000Z`).toISOString(),
      status,
    })),
  }));
}
