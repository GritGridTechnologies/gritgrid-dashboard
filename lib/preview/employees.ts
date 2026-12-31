import type { Employee, EmployeeStatus, EmploymentType } from "@/lib/domain/types";
import { hashString } from "@/lib/preview/seed";

type Row = [
  id: string,
  name: string,
  role: string,
  department: string,
  status: EmployeeStatus,
  employmentType: EmploymentType,
  location: string,
  joinedAt: string,
  managerId?: string,
];

const ROWS: Row[] = [
  ["emp_001", "Aarav Mehta", "Chief Executive Officer", "Leadership", "active", "full_time", "Bengaluru", "2021-02-01"],
  ["emp_002", "Priya Nair", "Chief Operating Officer", "Operations", "active", "full_time", "Bengaluru", "2021-03-15", "emp_001"],
  ["emp_003", "Rohan Deshpande", "Head of Engineering", "Engineering", "active", "full_time", "Pune", "2021-06-07", "emp_002"],
  ["emp_004", "Ananya Iyer", "Engineering Manager", "Engineering", "active", "full_time", "Bengaluru", "2022-01-10", "emp_003"],
  ["emp_005", "Kabir Sharma", "Senior Backend Engineer", "Engineering", "active", "full_time", "Remote", "2022-07-18", "emp_004"],
  ["emp_006", "Meera Krishnan", "Frontend Engineer", "Engineering", "active", "full_time", "Kochi", "2023-02-06", "emp_004"],
  ["emp_007", "Arjun Verma", "DevOps Engineer", "Engineering", "active", "full_time", "Pune", "2022-11-21", "emp_004"],
  ["emp_008", "Sneha Patil", "QA Engineer", "Engineering", "on_leave", "full_time", "Nagpur", "2023-05-02", "emp_004"],
  ["emp_009", "Rahul Sinha", "Data Engineer", "Engineering", "active", "full_time", "Bengaluru", "2023-08-14", "emp_004"],
  ["emp_010", "Yash Thakur", "AI Automation Engineer", "Engineering", "active", "full_time", "Indore", "2024-01-08", "emp_003"],
  ["emp_011", "Vikram Rao", "Delivery Manager", "Delivery", "active", "full_time", "Hyderabad", "2022-02-14", "emp_002"],
  ["emp_012", "Ishita Banerjee", "Project Coordinator", "Delivery", "active", "full_time", "Kolkata", "2023-09-11", "emp_011"],
  ["emp_013", "Dev Malhotra", "Solution Architect", "Delivery", "active", "full_time", "Gurugram", "2022-05-23", "emp_011"],
  ["emp_014", "Kavya Reddy", "Product Designer", "Design", "active", "full_time", "Hyderabad", "2022-09-05", "emp_011"],
  ["emp_015", "Nikhil Joshi", "UX Researcher", "Design", "probation", "contract", "Pune", "2026-11-02", "emp_014"],
  ["emp_016", "Farhan Qureshi", "Support Lead", "Support", "active", "full_time", "Mumbai", "2022-03-28", "emp_002"],
  ["emp_017", "Ritu Agarwal", "Support Specialist", "Support", "active", "full_time", "Jaipur", "2024-04-15", "emp_016"],
  ["emp_018", "Zoya Khan", "Customer Success Manager", "Support", "active", "full_time", "Lucknow", "2023-06-19", "emp_016"],
  ["emp_019", "Sameer Kulkarni", "Sales Manager", "Sales", "active", "full_time", "Mumbai", "2022-08-08", "emp_001"],
  ["emp_020", "Tanvi Shah", "Account Executive", "Sales", "active", "full_time", "Ahmedabad", "2024-02-19", "emp_019"],
  ["emp_021", "Pooja Hegde", "Content Strategist", "Growth", "active", "part_time", "Mangaluru", "2024-06-03", "emp_019"],
  ["emp_022", "Aditya Menon", "Finance Manager", "Finance", "active", "full_time", "Bengaluru", "2021-10-11", "emp_001"],
  ["emp_023", "Neha Kapoor", "People Operations Partner", "Operations", "active", "full_time", "Delhi", "2023-01-09", "emp_002"],
  ["emp_024", "Siddharth Bose", "Junior Developer", "Engineering", "inactive", "intern", "Remote", "2025-07-01", "emp_004"],
];

function emailFor(name: string): string {
  return `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@gritgrid.in`;
}

function phoneFor(id: string): string {
  const n = hashString(id) % 90000000;
  return `+91 9${String(n).padStart(8, "0")}`;
}

export function previewEmployees(): Employee[] {
  const byId = new Map(ROWS.map((r) => [r[0], r]));
  return ROWS.map(([id, name, role, department, status, employmentType, location, joinedAt, managerId]) => ({
    id,
    name,
    email: emailFor(name),
    phone: phoneFor(id),
    role,
    department,
    status,
    employmentType,
    location,
    joinedAt: new Date(`${joinedAt}T03:30:00.000Z`).toISOString(),
    managerId,
    managerName: managerId ? byId.get(managerId)?.[1] : undefined,
  }));
}

export const PREVIEW_DEPARTMENTS = [
  "Leadership",
  "Engineering",
  "Delivery",
  "Design",
  "Support",
  "Sales",
  "Growth",
  "Operations",
  "Finance",
] as const;
