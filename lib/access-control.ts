import type { Role } from "@/lib/constants";

type AccessUser = {
  role: Role | string;
  clientId?: string | null;
};

type ReportVisit = {
  clientId?: string | null;
  status: string;
  archivedAt?: Date | string | null;
  deletedAt?: Date | string | null;
};

const adminOnlyPaths = ["/users", "/aircraft-models"];
const operationalPaths = [
  "/dashboard",
  "/clients",
  "/aircraft",
  "/service-visits",
  "/recommendations",
  "/reports"
];

export function isPendingUser(user: AccessUser | null | undefined) {
  return user?.role === "PENDING_APPROVAL";
}

export function canAccessAppRoute(user: AccessUser | null | undefined, path: string) {
  if (!user || isPendingUser(user)) return false;
  if (adminOnlyPaths.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return user.role === "ADMIN";
  if (path === "/client-portal" || path.startsWith("/client-portal/")) return ["ADMIN", "TECHNICIAN", "CLIENT_VIEWER"].includes(user.role);
  if (operationalPaths.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return user.role === "ADMIN" || user.role === "TECHNICIAN";
  return true;
}

export function canUploadPhotos(user: AccessUser | null | undefined) {
  return user?.role === "ADMIN" || user?.role === "TECHNICIAN";
}

export function canAccessReportPdf(user: AccessUser | null | undefined, visit: ReportVisit | null | undefined) {
  if (!user || !visit || isPendingUser(user)) return false;
  if (user.role === "ADMIN" || user.role === "TECHNICIAN") return true;
  return user.role === "CLIENT_VIEWER" && user.clientId === visit.clientId && !visit.archivedAt && !visit.deletedAt && ["COMPLETED", "REPORT_SENT"].includes(visit.status);
}

export function canAccessScheduledVisit(user: AccessUser | null | undefined, visit: ReportVisit | null | undefined) {
  if (!user || !visit || isPendingUser(user)) return false;
  if (user.role === "ADMIN" || user.role === "TECHNICIAN") return true;
  return (
    user.role === "CLIENT_VIEWER" &&
    user.clientId === visit.clientId &&
    !visit.archivedAt &&
    !visit.deletedAt &&
    ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "REPORT_SENT"].includes(
      visit.status
    )
  );
}

export function canClientApproveVisit(user: AccessUser | null | undefined, visit: ReportVisit | null | undefined) {
  if (!user || !visit || isPendingUser(user)) return false;
  return user.role === "CLIENT_VIEWER" && user.clientId === visit.clientId && visit.status === "PENDING_CLIENT_APPROVAL";
}

export function canClientRequestVisitChange(user: AccessUser | null | undefined, visit: ReportVisit | null | undefined) {
  return canClientApproveVisit(user, visit);
}

export function canStartServiceVisit(user: AccessUser | null | undefined, visit: ReportVisit | null | undefined) {
  if (!user || !visit || isPendingUser(user)) return false;
  return (user.role === "ADMIN" || user.role === "TECHNICIAN") && visit.status === "SCHEDULED";
}

export function canCancelServiceVisit(user: AccessUser | null | undefined, visit: ReportVisit | null | undefined) {
  if (!user || !visit || isPendingUser(user) || visit.deletedAt) return false;
  return (user.role === "ADMIN" || user.role === "TECHNICIAN") && visit.status !== "CANCELED";
}

export function canArchiveServiceVisit(user: AccessUser | null | undefined, visit: ReportVisit | null | undefined) {
  if (!user || !visit || isPendingUser(user) || visit.deletedAt || visit.archivedAt) return false;
  return user.role === "ADMIN" || user.role === "TECHNICIAN";
}

export function canDeleteServiceVisit(user: AccessUser | null | undefined, visit: ReportVisit | null | undefined) {
  if (!user || !visit || isPendingUser(user) || visit.deletedAt) return false;
  return user.role === "ADMIN";
}

export function isVisitVisibleByDefault(visit: ReportVisit) {
  return !visit.archivedAt && !visit.deletedAt;
}

export function isVisitVisibleInClientPortal(visit: ReportVisit) {
  if (visit.deletedAt || visit.archivedAt) return false;
  return ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "CANCELED", "COMPLETED", "REPORT_SENT"].includes(visit.status);
}

export function clientPortalClientWhere(user: AccessUser) {
  return user.role === "CLIENT_VIEWER" ? { id: user.clientId ?? "__no_assigned_client__" } : undefined;
}

export function canClientViewerSeePhoto(user: AccessUser, photo: { clientVisible: boolean; clientId: string }) {
  if (user.role === "ADMIN" || user.role === "TECHNICIAN") return true;
  return user.role === "CLIENT_VIEWER" && photo.clientVisible && user.clientId === photo.clientId;
}
