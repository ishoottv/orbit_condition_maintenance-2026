import { describe, expect, it } from "vitest";
import {
  aircraftRotationIntervalDays,
  defaultServiceVisitType,
  recommendedServiceIntervalDays,
  resolveNextServiceSelection,
  serviceCategorySuggestedIntervalDays
} from "@/lib/recommendation-rules";

describe("recommended service rules", () => {
  it("defaults non-program work to individual service and enrolled work to program visit", () => {
    expect(defaultServiceVisitType("NONE")).toBe("INDIVIDUAL_SERVICE");
    expect(defaultServiceVisitType("RESET")).toBe("INDIVIDUAL_SERVICE");
    expect(defaultServiceVisitType("ORBIT", "ACTIVE_NON_PROGRAM")).toBe("INDIVIDUAL_SERVICE");
    expect(defaultServiceVisitType("ORBIT", "PROGRAM_ENROLLED")).toBe("PROGRAM_VISIT");
    expect(defaultServiceVisitType("ARMOR", "PROGRAM_ENROLLED")).toBe("PROGRAM_VISIT");
  });

  it("calculates non-program single engine rotation", () => {
    expect(aircraftRotationIntervalDays({ aircraftType: "Single Engine", usageProfile: "STANDARD", hangarStatus: "HANGARED", programType: "NONE" })).toBe(180);
    expect(aircraftRotationIntervalDays({ aircraftType: "Single Engine", usageProfile: "HIGH_USE", hangarStatus: "HANGARED", programType: "NONE" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Single Engine", usageProfile: "STANDARD", hangarStatus: "OUTDOOR", programType: "NONE" })).toBe(90);
  });

  it("calculates non-program twin engine rotation", () => {
    expect(aircraftRotationIntervalDays({ aircraftType: "Twin Engine", usageProfile: "STANDARD", hangarStatus: "HANGARED", programType: "NONE" })).toBe(180);
    expect(aircraftRotationIntervalDays({ aircraftType: "Twin Engine", usageProfile: "HIGH_USE", programType: "NONE" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Twin Engine", usageProfile: "CHARTER", programType: "NONE" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Twin Engine", usageProfile: "FLIGHT_DEPARTMENT", programType: "NONE" })).toBe(90);
  });

  it("calculates non-program turboprop rotation", () => {
    expect(aircraftRotationIntervalDays({ aircraftType: "Turboprop", usageProfile: "STANDARD", hangarStatus: "HANGARED", programType: "NONE" })).toBe(180);
    expect(aircraftRotationIntervalDays({ aircraftType: "Turboprop", usageProfile: "HIGH_USE", programType: "NONE" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Turboprop", usageProfile: "CHARTER", programType: "NONE" })).toBe(180);
    expect(aircraftRotationIntervalDays({ aircraftType: "Turboprop", usageProfile: "FLIGHT_DEPARTMENT", programType: "NONE" })).toBe(180);
  });

  it("calculates non-program jet rotation", () => {
    expect(aircraftRotationIntervalDays({ aircraftType: "Jet", usageProfile: "STANDARD", hangarStatus: "HANGARED", programType: "NONE" })).toBe(180);
    expect(aircraftRotationIntervalDays({ aircraftType: "Jet", usageProfile: "HIGH_USE", programType: "NONE" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Jet", usageProfile: "CHARTER", programType: "NONE" })).toBe(60);
    expect(aircraftRotationIntervalDays({ aircraftType: "Jet", usageProfile: "FLIGHT_DEPARTMENT", programType: "NONE" })).toBe(60);
  });

  it("calculates non-program helicopter rotation", () => {
    expect(aircraftRotationIntervalDays({ aircraftType: "Helicopter", usageProfile: "STANDARD", hangarStatus: "HANGARED", programType: "NONE" })).toBe(180);
    expect(aircraftRotationIntervalDays({ aircraftType: "Helicopter", usageProfile: "HIGH_USE", programType: "NONE" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Helicopter", usageProfile: "EMS", programType: "NONE" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Helicopter", usageProfile: "UTILITY", programType: "NONE" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Helicopter", usageProfile: "STANDARD", hangarStatus: "OUTDOOR", programType: "NONE" })).toBe(90);
  });

  it("uses updated program rotations", () => {
    expect(aircraftRotationIntervalDays({ aircraftType: "Jet", programType: "ORBIT", clientRelationshipType: "PROGRAM_ENROLLED" })).toBe(30);
    expect(aircraftRotationIntervalDays({ aircraftType: "Single Engine", programType: "MAINTAIN", clientRelationshipType: "PROGRAM_ENROLLED" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Helicopter", programType: "MAINTAIN", clientRelationshipType: "PROGRAM_ENROLLED" })).toBe(90);
    expect(aircraftRotationIntervalDays({ aircraftType: "Jet", programType: "ARMOR", clientRelationshipType: "PROGRAM_ENROLLED", ceramicCoatingStatus: "Active" })).toBe(180);
    expect(aircraftRotationIntervalDays({ aircraftType: "Jet", programType: "RESET" })).toBe(365);
    expect(aircraftRotationIntervalDays({ aircraftType: "Jet", programType: "CLARITY" })).toBe(180);
  });

  it("keeps recommendedServiceIntervalDays as primary aircraft rotation", () => {
    expect(recommendedServiceIntervalDays({ aircraftType: "Jet", usageProfile: "STANDARD", programType: "NONE", serviceCategory: "EXTERIOR_WASH" })).toBe(180);
  });

  it("calculates service category suggestions separately", () => {
    expect(serviceCategorySuggestedIntervalDays("EXTERIOR_WASH")).toBe(30);
    expect(serviceCategorySuggestedIntervalDays("INTERIOR_REFRESH")).toBe(60);
    expect(serviceCategorySuggestedIntervalDays("FULL_INTERIOR_DETAIL")).toBe(365);
    expect(serviceCategorySuggestedIntervalDays("FULL_EXTERIOR_DETAIL")).toBe(365);
    expect(serviceCategorySuggestedIntervalDays("PAINT_DECONTAMINATION")).toBe(365);
    expect(serviceCategorySuggestedIntervalDays("PAINT_CORRECTION")).toBe(365);
    expect(serviceCategorySuggestedIntervalDays("CERAMIC_COATING")).toBe(365);
    expect(serviceCategorySuggestedIntervalDays("BRIGHTWORK_POLISHING")).toBe(90);
    expect(serviceCategorySuggestedIntervalDays("WINDOW_CLEANING")).toBe(30);
    expect(serviceCategorySuggestedIntervalDays("WINDOW_RESTORATION")).toBe(365);
    expect(serviceCategorySuggestedIntervalDays("GEAR_WELL_CLEANING")).toBe(90);
    expect(serviceCategorySuggestedIntervalDays("DEICE_BOOT_CARE")).toBe(90);
  });

  it("marks manual-only service categories as no automatic suggestion", () => {
    expect(serviceCategorySuggestedIntervalDays("PRE_SALE_DETAIL")).toBeNull();
    expect(serviceCategorySuggestedIntervalDays("POST_TRIP_CLEANUP")).toBeNull();
    expect(serviceCategorySuggestedIntervalDays("CONDITION_INSPECTION_ONLY")).toBeNull();
    expect(serviceCategorySuggestedIntervalDays("CUSTOM")).toBeNull();
  });

  it("defaults complete-service selection to aircraft rotation and does not auto-apply service suggestions", () => {
    const serviceDate = new Date("2026-07-02T12:00:00.000Z");
    const selection = resolveNextServiceSelection({
      serviceDate,
      ruleInput: {
        aircraftType: "Jet",
        usageProfile: "STANDARD",
        programType: "NONE",
        serviceCategory: "EXTERIOR_WASH"
      }
    });

    expect(selection.interval).toBe(180);
    expect(selection.serviceInterval).toBe(30);
    expect(selection.calculationSource).toBe("AIRCRAFT_ROTATION");
    expect(selection.nextDate.toISOString().slice(0, 10)).toBe("2026-12-29");
  });

  it("saves service category suggestion only when explicitly selected", () => {
    const selection = resolveNextServiceSelection({
      choice: "SERVICE_CATEGORY_SUGGESTION",
      serviceDate: new Date("2026-07-02T12:00:00.000Z"),
      ruleInput: {
        aircraftType: "Jet",
        usageProfile: "STANDARD",
        programType: "NONE",
        serviceCategory: "EXTERIOR_WASH"
      }
    });

    expect(selection.interval).toBe(30);
    expect(selection.calculationSource).toBe("SERVICE_CATEGORY_SUGGESTION");
    expect(selection.nextDate.toISOString().slice(0, 10)).toBe("2026-08-01");
  });

  it("requires and saves custom date overrides", () => {
    expect(() =>
      resolveNextServiceSelection({
        choice: "MANUAL_OVERRIDE",
        serviceDate: new Date("2026-07-02T12:00:00.000Z"),
        ruleInput: { aircraftType: "Jet", usageProfile: "STANDARD", programType: "NONE" }
      })
    ).toThrow("Choose a custom next service date.");

    const selection = resolveNextServiceSelection({
      choice: "MANUAL_OVERRIDE",
      serviceDate: new Date("2026-07-02T12:00:00.000Z"),
      customDate: new Date("2026-09-15T00:00:00.000Z"),
      customServiceType: "JetGlow Maintain",
      ruleInput: { aircraftType: "Jet", usageProfile: "STANDARD", programType: "NONE" }
    });

    expect(selection.calculationSource).toBe("MANUAL_OVERRIDE");
    expect(selection.nextType).toBe("JetGlow Maintain");
    expect(selection.nextDate.toISOString().slice(0, 10)).toBe("2026-09-15");
    expect(selection.overrideEnabled).toBe(true);
  });

  it("saves program-specific calculation sources for aircraft rotation", () => {
    const serviceDate = new Date("2026-07-02T12:00:00.000Z");
    expect(resolveNextServiceSelection({ serviceDate, ruleInput: { aircraftType: "Jet", programType: "ORBIT", clientRelationshipType: "PROGRAM_ENROLLED" } }).calculationSource).toBe("PROGRAM_ORBIT");
    expect(resolveNextServiceSelection({ serviceDate, ruleInput: { aircraftType: "Jet", programType: "MAINTAIN", clientRelationshipType: "PROGRAM_ENROLLED" } }).calculationSource).toBe("PROGRAM_MAINTAIN");
    expect(resolveNextServiceSelection({ serviceDate, ruleInput: { aircraftType: "Jet", programType: "ARMOR", clientRelationshipType: "PROGRAM_ENROLLED" } }).calculationSource).toBe("PROGRAM_ARMOR");
    expect(resolveNextServiceSelection({ serviceDate, ruleInput: { aircraftType: "Jet", programType: "RESET" } }).calculationSource).toBe("PROGRAM_RESET");
    expect(resolveNextServiceSelection({ serviceDate, ruleInput: { aircraftType: "Jet", programType: "CLARITY" } }).calculationSource).toBe("PROGRAM_CLARITY");
  });
});
