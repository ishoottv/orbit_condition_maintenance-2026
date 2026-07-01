import { describe, expect, it } from "vitest";
import {
  canAccessAppRoute,
  canAccessReportPdf,
  canAccessScheduledVisit,
  canArchiveServiceVisit,
  canCancelServiceVisit,
  canClientApproveVisit,
  canClientRequestVisitChange,
  canDeleteServiceVisit,
  canStartServiceVisit,
  canClientViewerSeePhoto,
  canUploadPhotos,
  clientPortalClientWhere,
  isVisitVisibleByDefault,
  isVisitVisibleInClientPortal
} from "@/lib/access-control";
import { requireNonEmptyReason, validateDeleteConfirmation } from "@/lib/service-visit-management";
import { conditionScoreClientVisible } from "@/lib/condition-score-policy";
import { photoClientVisibleForUpload, photoStoragePath } from "@/lib/photo-policy";

const admin = { role: "ADMIN", clientId: null };
const technician = { role: "TECHNICIAN", clientId: null };
const viewer = { role: "CLIENT_VIEWER", clientId: "client-a" };
const otherViewer = { role: "CLIENT_VIEWER", clientId: "client-b" };
const pending = { role: "PENDING_APPROVAL", clientId: null };

describe("access control policy", () => {
  it("blocks client viewers from admin and operational routes", () => {
    for (const path of ["/dashboard", "/clients", "/aircraft", "/aircraft-models", "/service-visits", "/recommendations", "/reports", "/users"]) {
      expect(canAccessAppRoute(viewer, path), path).toBe(false);
    }

    expect(canAccessAppRoute(viewer, "/client-portal")).toBe(true);
  });

  it("scopes client portal queries to the assigned client", () => {
    expect(clientPortalClientWhere(viewer)).toEqual({ id: "client-a" });
    expect(clientPortalClientWhere(admin)).toBeUndefined();
    expect(clientPortalClientWhere(technician)).toBeUndefined();
  });

  it("blocks pending users from app data routes and uploads", () => {
    expect(canAccessAppRoute(pending, "/client-portal")).toBe(false);
    expect(canAccessAppRoute(pending, "/dashboard")).toBe(false);
    expect(canAccessReportPdf(pending, { clientId: "client-a", status: "COMPLETED" })).toBe(false);
    expect(canUploadPhotos(pending)).toBe(false);
  });

  it("enforces report PDF ownership for client viewers", () => {
    const completedVisit = { clientId: "client-a", status: "COMPLETED" };
    const draftVisit = { clientId: "client-a", status: "IN_PROGRESS" };

    expect(canAccessReportPdf(admin, completedVisit)).toBe(true);
    expect(canAccessReportPdf(technician, completedVisit)).toBe(true);
    expect(canAccessReportPdf(viewer, completedVisit)).toBe(true);
    expect(canAccessReportPdf(otherViewer, completedVisit)).toBe(false);
    expect(canAccessReportPdf(viewer, draftVisit)).toBe(false);
  });

  it("enforces scheduled-service PDF ownership for client viewers", () => {
    const scheduledVisit = { clientId: "client-a", status: "SCHEDULED" };
    const proposedVisit = { clientId: "client-a", status: "PENDING_CLIENT_APPROVAL" };
    const inProgressVisit = { clientId: "client-a", status: "IN_PROGRESS" };

    expect(canAccessScheduledVisit(admin, scheduledVisit)).toBe(true);
    expect(canAccessScheduledVisit(technician, scheduledVisit)).toBe(true);
    expect(canAccessScheduledVisit(viewer, scheduledVisit)).toBe(true);
    expect(canAccessScheduledVisit(viewer, proposedVisit)).toBe(true);
    expect(canAccessScheduledVisit(otherViewer, scheduledVisit)).toBe(false);
    expect(canAccessScheduledVisit(viewer, inProgressVisit)).toBe(true);
    expect(canAccessScheduledVisit(pending, scheduledVisit)).toBe(false);
  });

  it("allows client viewers to approve or request changes only for their own proposed visits", () => {
    const proposedVisit = { clientId: "client-a", status: "PENDING_CLIENT_APPROVAL" };
    const scheduledVisit = { clientId: "client-a", status: "SCHEDULED" };

    expect(canClientApproveVisit(viewer, proposedVisit)).toBe(true);
    expect(canClientRequestVisitChange(viewer, proposedVisit)).toBe(true);
    expect(canClientApproveVisit(otherViewer, proposedVisit)).toBe(false);
    expect(canClientApproveVisit(viewer, scheduledVisit)).toBe(false);
    expect(canClientApproveVisit(pending, proposedVisit)).toBe(false);
  });

  it("blocks service start before client approval", () => {
    expect(canStartServiceVisit(technician, { clientId: "client-a", status: "PENDING_CLIENT_APPROVAL" })).toBe(false);
    expect(canStartServiceVisit(technician, { clientId: "client-a", status: "CHANGE_REQUESTED" })).toBe(false);
    expect(canStartServiceVisit(technician, { clientId: "client-a", status: "SCHEDULED" })).toBe(true);
    expect(canStartServiceVisit(viewer, { clientId: "client-a", status: "SCHEDULED" })).toBe(false);
  });

  it("limits service visit delete to admins and allows technician cancel/archive only", () => {
    const activeVisit = { clientId: "client-a", status: "SCHEDULED", archivedAt: null, deletedAt: null };
    const deletedVisit = { clientId: "client-a", status: "SCHEDULED", archivedAt: null, deletedAt: new Date() };

    expect(canCancelServiceVisit(admin, activeVisit)).toBe(true);
    expect(canCancelServiceVisit(technician, activeVisit)).toBe(true);
    expect(canCancelServiceVisit(viewer, activeVisit)).toBe(false);
    expect(canArchiveServiceVisit(admin, activeVisit)).toBe(true);
    expect(canArchiveServiceVisit(technician, activeVisit)).toBe(true);
    expect(canArchiveServiceVisit(viewer, activeVisit)).toBe(false);
    expect(canDeleteServiceVisit(admin, activeVisit)).toBe(true);
    expect(canDeleteServiceVisit(technician, activeVisit)).toBe(false);
    expect(canDeleteServiceVisit(viewer, activeVisit)).toBe(false);
    expect(canDeleteServiceVisit(pending, activeVisit)).toBe(false);
    expect(canCancelServiceVisit(admin, deletedVisit)).toBe(false);
  });

  it("hides archived and deleted visits from default and client portal visibility", () => {
    expect(isVisitVisibleByDefault({ clientId: "client-a", status: "SCHEDULED", archivedAt: null, deletedAt: null })).toBe(true);
    expect(isVisitVisibleByDefault({ clientId: "client-a", status: "SCHEDULED", archivedAt: new Date(), deletedAt: null })).toBe(false);
    expect(isVisitVisibleByDefault({ clientId: "client-a", status: "SCHEDULED", archivedAt: null, deletedAt: new Date() })).toBe(false);
    expect(isVisitVisibleInClientPortal({ clientId: "client-a", status: "CANCELED", archivedAt: null, deletedAt: null })).toBe(true);
    expect(isVisitVisibleInClientPortal({ clientId: "client-a", status: "COMPLETED", archivedAt: new Date(), deletedAt: null })).toBe(false);
    expect(isVisitVisibleInClientPortal({ clientId: "client-a", status: "REPORT_SENT", archivedAt: null, deletedAt: new Date() })).toBe(false);
  });

  it("requires explicit delete confirmation and reason", () => {
    expect(() => validateDeleteConfirmation("delete", "Duplicate test record")).toThrow("Type DELETE");
    expect(() => validateDeleteConfirmation("DELETE", "")).toThrow("Deletion reason is required");
    expect(validateDeleteConfirmation("DELETE", "Duplicate test record")).toBe("Duplicate test record");
    expect(() => requireNonEmptyReason("", "Cancellation reason")).toThrow("Cancellation reason is required");
  });

  it("hides internal-only photos from client viewers", () => {
    expect(canClientViewerSeePhoto(viewer, { clientId: "client-a", clientVisible: true })).toBe(true);
    expect(canClientViewerSeePhoto(viewer, { clientId: "client-a", clientVisible: false })).toBe(false);
    expect(canClientViewerSeePhoto(viewer, { clientId: "client-b", clientVisible: true })).toBe(false);
    expect(canClientViewerSeePhoto(admin, { clientId: "client-a", clientVisible: false })).toBe(true);
  });

  it("treats condition scores as always client-facing", () => {
    expect(conditionScoreClientVisible()).toBe(true);
  });

  it("defaults condition-score photos to client-facing and keeps a score-specific path", () => {
    expect(photoClientVisibleForUpload("score-a", null)).toBe(true);
    expect(photoClientVisibleForUpload("score-a", "false")).toBe(true);
    expect(photoClientVisibleForUpload(null, "true")).toBe(true);
    expect(photoClientVisibleForUpload(null, null)).toBe(false);
    expect(
      photoStoragePath({
        aircraftId: "aircraft-a",
        serviceVisitId: "visit-a",
        conditionScoreId: "score-a",
        fileName: "brightwork after.jpg",
        timestamp: 123
      })
    ).toBe("service-visits/visit-a/condition-scores/score-a/123-brightwork-after.jpg");
  });
});
