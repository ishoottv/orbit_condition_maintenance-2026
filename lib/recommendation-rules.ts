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

export type NextServiceChoice = "AIRCRAFT_ROTATION" | "SERVICE_CATEGORY_SUGGESTION" | "MANUAL_OVERRIDE";

export type NextServiceSelectionInput = {
  choice?: string | null;
  serviceDate: Date;
  ruleInput: RecommendationRuleInput;
  customDate?: Date | null;
  customServiceType?: string | null;
  customIntervalDays?: number | null;
};

const categoryIntervals: Record<string, number | null> = {
  EXTERIOR_WASH: 30,
  INTERIOR_REFRESH: 60,
  FULL_INTERIOR_DETAIL: 365,
  FULL_EXTERIOR_DETAIL: 365,
  PAINT_DECONTAMINATION: 365,
  PAINT_CORRECTION: 365,
  CERAMIC_COATING: 365,
  BRIGHTWORK_POLISHING: 90,
  WINDOW_CLEANING: 30,
  WINDOW_RESTORATION: 365,
  GEAR_WELL_CLEANING: 90,
  DEICE_BOOT_CARE: 90,
  PRE_SALE_DETAIL: null,
  POST_TRIP_CLEANUP: null,
  CONDITION_INSPECTION_ONLY: null,
  CUSTOM: null
};

export function suggestedFollowUpIntervalDays(serviceCategory?: string | null) {
  return serviceCategory ? categoryIntervals[serviceCategory] ?? null : null;
}

export function serviceCategorySuggestedIntervalDays(serviceCategory?: string | null) {
  return suggestedFollowUpIntervalDays(serviceCategory);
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
  return aircraftRotationIntervalDays(input);
}

// Aircraft/program rotation is the primary recommendation. Service category
// intervals are secondary suggestions only and should be saved only when staff
// selects "Use Service Suggestion" on the Complete Service screen.
export function aircraftRotationIntervalDays(input: RecommendationRuleInput) {
  const program = input.programType ?? "NONE";
  const enrolled = isProgramEnrolled(program, input.clientRelationshipType);
  const aircraftType = input.aircraftType ?? "";
  const usage = input.usageProfile ?? "STANDARD";
  const hangar = input.hangarStatus ?? "UNKNOWN";

  if (enrolled && program === "ORBIT") return 30;
  if (enrolled && program === "ARMOR") return coatingIsActive(input.ceramicCoatingStatus) ? 180 : 180;
  if (enrolled && program === "MAINTAIN") {
    if (["Single Engine", "Twin Engine", "Turboprop", "Jet", "Helicopter"].includes(aircraftType)) return 90;
    return 90;
  }
  if (program === "RESET") return 365;
  if (program === "CLARITY") return 180;

  if (aircraftType === "Single Engine") return usage === "HIGH_USE" || hangar === "OUTDOOR" || usage === "OUTDOOR_STORED" ? 90 : 180;
  if (aircraftType === "Twin Engine") {
    if (usage === "CHARTER" || usage === "FLIGHT_DEPARTMENT" || usage === "BUSINESS" || usage === "HIGH_USE") return 90;
    return 180;
  }
  if (aircraftType === "Turboprop") {
    if (usage === "HIGH_USE") return 90;
    return 180;
  }
  if (aircraftType === "Jet") {
    if (usage === "CHARTER" || usage === "FLIGHT_DEPARTMENT" || usage === "BUSINESS") return 60;
    if (usage === "HIGH_USE") return 90;
    return 180;
  }
  if (aircraftType === "Helicopter") {
    if (["HIGH_USE", "CHARTER", "EMS", "UTILITY", "OUTDOOR_STORED", "COMMERCIAL"].includes(usage) || hangar === "OUTDOOR") return 90;
    return 180;
  }

  return null;
}

export function recommendedServiceType(input: RecommendationRuleInput) {
  if (isProgramEnrolled(input.programType, input.clientRelationshipType) && input.programType === "ORBIT") return "ORBIT Visit";
  if (isProgramEnrolled(input.programType, input.clientRelationshipType) && input.programType === "MAINTAIN") return "MAINTAIN Visit";
  if (isProgramEnrolled(input.programType, input.clientRelationshipType) && input.programType === "ARMOR") return "Ceramic Coating Maintenance";
  if (input.programType === "RESET") return "RESET Service";
  if (input.programType === "CLARITY") return "CLARITY Service";
  const category = input.serviceCategory ?? "CUSTOM";
  return serviceCategoryLabels[category as keyof typeof serviceCategoryLabels] ?? "Recommended Next Service";
}

export function serviceCategoryRecommendedServiceType(serviceCategory?: string | null) {
  const category = serviceCategory ?? "CUSTOM";
  return serviceCategoryLabels[category as keyof typeof serviceCategoryLabels] ?? "Service-specific suggestion";
}

export function nextServiceCalculationSource(input: RecommendationRuleInput) {
  if (isProgramEnrolled(input.programType, input.clientRelationshipType) && input.programType === "ORBIT") return "PROGRAM_ORBIT";
  if (isProgramEnrolled(input.programType, input.clientRelationshipType) && input.programType === "MAINTAIN") return "PROGRAM_MAINTAIN";
  if (isProgramEnrolled(input.programType, input.clientRelationshipType) && input.programType === "ARMOR") return "PROGRAM_ARMOR";
  if (input.programType === "RESET") return "PROGRAM_RESET";
  if (input.programType === "CLARITY") return "PROGRAM_CLARITY";
  return "AIRCRAFT_ROTATION";
}

export function resolveNextServiceSelection({
  choice = "AIRCRAFT_ROTATION",
  serviceDate,
  ruleInput,
  customDate,
  customServiceType,
  customIntervalDays
}: NextServiceSelectionInput) {
  const aircraftInterval = aircraftRotationIntervalDays(ruleInput);
  const serviceInterval = serviceCategorySuggestedIntervalDays(ruleInput.serviceCategory);
  const aircraftDate = aircraftInterval ? addDays(serviceDate, aircraftInterval) : null;
  const serviceDateSuggestion = serviceInterval ? addDays(serviceDate, serviceInterval) : null;
  const selectedChoice = normalizeNextServiceChoice(choice);

  if (selectedChoice === "SERVICE_CATEGORY_SUGGESTION") {
    if (!serviceInterval || !serviceDateSuggestion) throw new Error("This service category requires a custom next service date.");
    return {
      interval: serviceInterval,
      nextDate: serviceDateSuggestion,
      nextType: serviceCategoryRecommendedServiceType(ruleInput.serviceCategory),
      calculationSource: "SERVICE_CATEGORY_SUGGESTION",
      aircraftInterval,
      aircraftDate,
      serviceInterval,
      serviceDateSuggestion,
      overrideEnabled: false
    };
  }

  if (selectedChoice === "MANUAL_OVERRIDE") {
    if (!customDate) throw new Error("Choose a custom next service date.");
    return {
      interval: customIntervalDays ?? null,
      nextDate: customDate,
      nextType: customServiceType ?? recommendedServiceType(ruleInput),
      calculationSource: "MANUAL_OVERRIDE",
      aircraftInterval,
      aircraftDate,
      serviceInterval,
      serviceDateSuggestion,
      overrideEnabled: true
    };
  }

  if (!aircraftInterval || !aircraftDate) throw new Error("Aircraft rotation could not be calculated. Choose a custom next service date.");
  return {
    interval: aircraftInterval,
    nextDate: aircraftDate,
    nextType: recommendedServiceType(ruleInput),
    calculationSource: nextServiceCalculationSource(ruleInput),
    aircraftInterval,
    aircraftDate,
    serviceInterval,
    serviceDateSuggestion,
    overrideEnabled: false
  };
}

function normalizeNextServiceChoice(value?: string | null): NextServiceChoice {
  if (value === "SERVICE_CATEGORY_SUGGESTION" || value === "MANUAL_OVERRIDE") return value;
  return "AIRCRAFT_ROTATION";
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
