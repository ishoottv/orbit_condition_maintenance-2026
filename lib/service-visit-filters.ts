import type { Prisma } from "@prisma/client";

export type ServiceVisitFilter =
  | "active"
  | "pending-client-approval"
  | "change-requested"
  | "scheduled"
  | "in-progress"
  | "completed"
  | "canceled"
  | "archived"
  | "deleted";

export const serviceVisitFilters: { key: ServiceVisitFilter; label: string; adminOnly?: boolean }[] = [
  { key: "active", label: "Active" },
  { key: "pending-client-approval", label: "Pending Approval" },
  { key: "change-requested", label: "Change Requested" },
  { key: "scheduled", label: "Scheduled" },
  { key: "in-progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
  { key: "canceled", label: "Canceled" },
  { key: "archived", label: "Archived" },
  { key: "deleted", label: "Deleted", adminOnly: true }
];

export function normalizeServiceVisitFilter(value?: string | string[] | null, isAdmin = false): ServiceVisitFilter {
  const filter = Array.isArray(value) ? value[0] : value;
  const normalized = filter === "pending" ? "pending-client-approval" : filter;
  const match = serviceVisitFilters.find((item) => item.key === normalized);
  if (!match) return "active";
  if (match.adminOnly && !isAdmin) return "active";
  return match.key;
}

export function serviceVisitWhere(filter: ServiceVisitFilter): Prisma.ServiceVisitWhereInput {
  if (filter === "pending-client-approval") return { archivedAt: null, deletedAt: null, status: "PENDING_CLIENT_APPROVAL" };
  if (filter === "change-requested") return { archivedAt: null, deletedAt: null, status: "CHANGE_REQUESTED" };
  if (filter === "scheduled") return { archivedAt: null, deletedAt: null, status: "SCHEDULED" };
  if (filter === "in-progress") return { archivedAt: null, deletedAt: null, status: "IN_PROGRESS" };
  if (filter === "completed") return { archivedAt: null, deletedAt: null, status: { in: ["COMPLETED", "REPORT_SENT"] } };
  if (filter === "canceled") return { archivedAt: null, deletedAt: null, status: "CANCELED" };
  if (filter === "archived") return { archivedAt: { not: null }, deletedAt: null };
  if (filter === "deleted") return { deletedAt: { not: null } };
  return {
    archivedAt: null,
    deletedAt: null,
    status: { in: ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "DRAFT", "IN_PROGRESS"] }
  };
}
