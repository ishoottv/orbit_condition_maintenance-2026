import { describe, expect, it } from "vitest";
import { defaultServiceVisitType, recommendedServiceIntervalDays, suggestedFollowUpIntervalDays } from "@/lib/recommendation-rules";

describe("recommended service rules", () => {
  it("defaults non-program work to individual service and enrolled work to program visit", () => {
    expect(defaultServiceVisitType("NONE")).toBe("INDIVIDUAL_SERVICE");
    expect(defaultServiceVisitType("RESET")).toBe("INDIVIDUAL_SERVICE");
    expect(defaultServiceVisitType("ORBIT", "ACTIVE_NON_PROGRAM")).toBe("INDIVIDUAL_SERVICE");
    expect(defaultServiceVisitType("ORBIT", "PROGRAM_ENROLLED")).toBe("PROGRAM_VISIT");
    expect(defaultServiceVisitType("ARMOR", "PROGRAM_ENROLLED")).toBe("PROGRAM_VISIT");
  });

  it("uses service category follow-up interval suggestions", () => {
    expect(suggestedFollowUpIntervalDays("EXTERIOR_WASH")).toBe(45);
    expect(suggestedFollowUpIntervalDays("FULL_INTERIOR_DETAIL")).toBe(120);
    expect(suggestedFollowUpIntervalDays("CUSTOM")).toBeNull();
  });

  it("calculates non-program active customer intervals by aircraft and usage", () => {
    expect(recommendedServiceIntervalDays({ aircraftType: "Jet", usageProfile: "STANDARD", programType: "NONE" })).toBe(60);
    expect(recommendedServiceIntervalDays({ aircraftType: "Jet", usageProfile: "FLIGHT_DEPARTMENT", programType: "NONE" })).toBe(30);
    expect(recommendedServiceIntervalDays({ aircraftType: "Turboprop", usageProfile: "CHARTER", programType: "NONE" })).toBe(30);
    expect(recommendedServiceIntervalDays({ aircraftType: "Single Engine", usageProfile: "LOW_USE", hangarStatus: "OUTDOOR", programType: "NONE" })).toBe(90);
  });

  it("uses program-specific intervals when enrolled", () => {
    expect(recommendedServiceIntervalDays({ aircraftType: "Jet", usageProfile: "STANDARD", programType: "ORBIT", clientRelationshipType: "ACTIVE_NON_PROGRAM" })).toBe(60);
    expect(recommendedServiceIntervalDays({ aircraftType: "Jet", usageProfile: "STANDARD", programType: "ORBIT", clientRelationshipType: "PROGRAM_ENROLLED" })).toBe(30);
    expect(recommendedServiceIntervalDays({ aircraftType: "Single Engine", usageProfile: "STANDARD", programType: "MAINTAIN", clientRelationshipType: "PROGRAM_ENROLLED" })).toBe(180);
    expect(recommendedServiceIntervalDays({ aircraftType: "Helicopter", usageProfile: "STANDARD", programType: "MAINTAIN", clientRelationshipType: "PROGRAM_ENROLLED" })).toBe(60);
    expect(recommendedServiceIntervalDays({ aircraftType: "Jet", usageProfile: "CHARTER", programType: "ARMOR", clientRelationshipType: "PROGRAM_ENROLLED", ceramicCoatingStatus: "Active" })).toBe(60);
  });
});
