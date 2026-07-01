import { describe, expect, it } from "vitest";
import { assignableUserRoles, conditionCategories, jobStatuses, reportDisclaimer, roles, serviceTypes } from "@/lib/constants";

describe("JetGlow Phase 1 constants", () => {
  it("includes all required condition score categories", () => {
    expect(conditionCategories).toHaveLength(11);
    expect(conditionCategories).toContain("Exterior paint");
    expect(conditionCategories).toContain("De-ice boots");
  });

  it("includes branded service program visit types", () => {
    expect(serviceTypes).toContain("ORBIT Visit");
    expect(serviceTypes).toContain("MAINTAIN Visit");
    expect(serviceTypes).toContain("RESET Service");
    expect(serviceTypes).toContain("CLARITY Service");
  });

  it("separates scheduled visits from in-progress service work", () => {
    expect(jobStatuses).toContain("PENDING_CLIENT_APPROVAL");
    expect(jobStatuses).toContain("CHANGE_REQUESTED");
    expect(jobStatuses).toContain("SCHEDULED");
    expect(jobStatuses).toContain("IN_PROGRESS");
    expect(jobStatuses).toContain("CANCELED");
  });

  it("keeps the report disclaimer explicit about airworthiness", () => {
    expect(reportDisclaimer).toContain("not an aircraft maintenance inspection");
    expect(reportDisclaimer).toContain("airworthiness");
  });

  it("keeps unknown Google users out of approved roles by default", () => {
    expect(roles).toContain("PENDING_APPROVAL");
    expect(assignableUserRoles).toContain("PENDING_APPROVAL");
  });
});
