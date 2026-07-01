import { serviceCategoryLabels } from "@/lib/constants";

export type RecommendationRuleInput = {
  aircraftType?: string | null;
  usageProfile?: string | null;
  hangarStatus?: string | null;
  programType?: string | null;
  clientRelationshipType?: string | null;
  serviceCategory?: string | null;
  ceramicCoatingStatus?: string | null;
};

const categoryIntervals: Record<string, number | null> = {
  EXTERIOR_WASH: 45,
  INTERIOR_REFRESH: 45,
  FULL_INTERIOR_DETAIL: 120,
  FULL_EXTERIOR_DETAIL: 120,
  PAINT_DECONTAMINATION: 120,
  PAINT_CORRECTION: 180,
  CERAMIC_COATING: 90,
  BRIGHTWORK_POLISHING: 90,
  WINDOW_CLEANING: 60,
  WINDOW_RESTORATION: 180,
  GEAR_WELL_CLEANING: 120,
  DEICE_BOOT_CARE: 90,
  PRE_SALE_DETAIL: null,
  POST_TRIP_CLEANUP: 30,
  AIRSHOW_DISPLAY_PREP: 30,
  CONDITION_INSPECTION_ONLY: 60,
  CUSTOM: null
};

export function suggestedFollowUpIntervalDays(serviceCategory?: string | null) {
  return serviceCategory ? categoryIntervals[serviceCategory] ?? null : null;
}

export function defaultServiceVisitType(programType?: string | null, clientRelationshipType?: string | null) {
  return isProgramEnrolled(programType, clientRelationshipType) ? "PROGRAM_VISIT" : "INDIVIDUAL_SERVICE";
}

export function defaultClientRelationshipType(programType?: string | null, requestedRelationship?: string | null) {
  const relationship = requestedRelationship || "ACTIVE_NON_PROGRAM";
  if (relationship === "ACTIVE_NON_PROGRAM" && isProgramProgramType(programType)) return "PROGRAM_ENROLLED";
  return relationship;
}

export function recommendedServiceIntervalDays(input: RecommendationRuleInput) {
  const program = input.programType ?? "NONE";
  const enrolled = isProgramEnrolled(program, input.clientRelationshipType);
  const aircraftType = input.aircraftType ?? "";
  const usage = input.usageProfile ?? "STANDARD";
  const hangar = input.hangarStatus ?? "UNKNOWN";

  if (enrolled && program === "ORBIT") return 30;
  if (enrolled && program === "ARMOR") {
    if (usage === "CHARTER" || usage === "FLIGHT_DEPARTMENT") return 60;
    return coatingIsActive(input.ceramicCoatingStatus) ? 90 : suggestedFollowUpIntervalDays(input.serviceCategory);
  }
  if (enrolled && program === "MAINTAIN") {
    if (aircraftType === "Single Engine") return 180;
    if (aircraftType === "Twin Engine") return 120;
    if (aircraftType === "Turboprop") return 90;
    if (aircraftType === "Jet") return 90;
    if (aircraftType === "Helicopter") return 60;
  }
  if (program === "RESET" || program === "CLARITY") return suggestedFollowUpIntervalDays(input.serviceCategory);

  if (aircraftType === "Single Engine") return usage === "HIGH_USE" || hangar === "OUTDOOR" || usage === "OUTDOOR_STORED" ? 90 : 180;
  if (aircraftType === "Twin Engine") {
    if (usage === "CHARTER" || usage === "FLIGHT_DEPARTMENT") return 60;
    if (usage === "HIGH_USE") return 90;
    return 120;
  }
  if (aircraftType === "Turboprop") {
    if (usage === "CHARTER" || usage === "FLIGHT_DEPARTMENT") return 30;
    if (usage === "HIGH_USE") return 60;
    return 90;
  }
  if (aircraftType === "Jet") return usage === "CHARTER" || usage === "FLIGHT_DEPARTMENT" ? 30 : 60;
  if (aircraftType === "Helicopter") {
    if (["HIGH_USE", "CHARTER", "EMS", "UTILITY", "OUTDOOR_STORED"].includes(usage) || hangar === "OUTDOOR") return 30;
    return 60;
  }

  return suggestedFollowUpIntervalDays(input.serviceCategory);
}

export function recommendedServiceType(input: RecommendationRuleInput) {
  if (isProgramEnrolled(input.programType, input.clientRelationshipType) && input.programType === "ORBIT") return "ORBIT Visit";
  if (isProgramEnrolled(input.programType, input.clientRelationshipType) && input.programType === "MAINTAIN") return "MAINTAIN Visit";
  if (isProgramEnrolled(input.programType, input.clientRelationshipType) && input.programType === "ARMOR") return "Ceramic Coating Maintenance";
  const category = input.serviceCategory ?? "CUSTOM";
  return serviceCategoryLabels[category as keyof typeof serviceCategoryLabels] ?? "Recommended Next Service";
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function coatingIsActive(value?: string | null) {
  return Boolean(value && !/no coating|none|expired/i.test(value));
}

function isProgramEnrolled(programType?: string | null, clientRelationshipType?: string | null) {
  return clientRelationshipType === "PROGRAM_ENROLLED" && isProgramProgramType(programType);
}

function isProgramProgramType(programType?: string | null) {
  return Boolean(programType && !["NONE", "RESET", "CLARITY"].includes(programType));
}
