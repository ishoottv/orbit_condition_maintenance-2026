import { describe, expect, it } from "vitest";
import { normalizeServiceVisitFilter, serviceVisitWhere } from "@/lib/service-visit-filters";

describe("service visit filters", () => {
  it("normalizes dashboard filter aliases", () => {
    expect(normalizeServiceVisitFilter("active")).toBe("active");
    expect(normalizeServiceVisitFilter("pending")).toBe("pending-client-approval");
    expect(normalizeServiceVisitFilter("pending-client-approval")).toBe("pending-client-approval");
    expect(normalizeServiceVisitFilter("in-progress")).toBe("in-progress");
    expect(normalizeServiceVisitFilter("unknown")).toBe("active");
  });

  it("keeps deleted filter admin-only", () => {
    expect(normalizeServiceVisitFilter("deleted", false)).toBe("active");
    expect(normalizeServiceVisitFilter("deleted", true)).toBe("deleted");
  });

  it("builds safe where clauses for dashboard-linked filters", () => {
    expect(serviceVisitWhere("pending-client-approval")).toMatchObject({ archivedAt: null, deletedAt: null, status: "PENDING_CLIENT_APPROVAL" });
    expect(serviceVisitWhere("change-requested")).toMatchObject({ archivedAt: null, deletedAt: null, status: "CHANGE_REQUESTED" });
    expect(serviceVisitWhere("scheduled")).toMatchObject({ archivedAt: null, deletedAt: null, status: "SCHEDULED" });
    expect(serviceVisitWhere("in-progress")).toMatchObject({ archivedAt: null, deletedAt: null, status: "IN_PROGRESS" });
    expect(serviceVisitWhere("archived")).toMatchObject({ archivedAt: { not: null }, deletedAt: null });
  });
});
