export const appName = "JetGlow Orbit";

export const roles = ["ADMIN", "TECHNICIAN", "CLIENT_VIEWER", "PENDING_APPROVAL"] as const;
export type Role = (typeof roles)[number];
export const approvedRoles = ["ADMIN", "TECHNICIAN", "CLIENT_VIEWER"] as const;
export type ApprovedRole = (typeof approvedRoles)[number];
export const assignableUserRoles = ["ADMIN", "TECHNICIAN", "CLIENT_VIEWER", "PENDING_APPROVAL"] as const;

export const programTypes = ["NONE", "ORBIT", "MAINTAIN", "RESET", "ARMOR", "CLARITY"] as const;

export const clientRelationshipTypes = ["ACTIVE_NON_PROGRAM", "PROGRAM_ENROLLED", "PROSPECT", "INACTIVE", "ARCHIVED"] as const;
export const usageProfiles = ["LOW_USE", "STANDARD", "HIGH_USE", "CHARTER", "FLIGHT_DEPARTMENT", "EMS", "UTILITY", "OUTDOOR_STORED"] as const;
export const hangarStatuses = ["HANGARED", "OUTDOOR", "MIXED", "UNKNOWN"] as const;
export const serviceVisitTypes = ["INDIVIDUAL_SERVICE", "PROGRAM_VISIT", "FOLLOW_UP_SERVICE", "INSPECTION_ONLY", "WARRANTY_OR_TOUCHUP"] as const;
export const serviceCategories = [
  "EXTERIOR_WASH",
  "INTERIOR_REFRESH",
  "FULL_INTERIOR_DETAIL",
  "FULL_EXTERIOR_DETAIL",
  "PAINT_DECONTAMINATION",
  "PAINT_CORRECTION",
  "CERAMIC_COATING",
  "BRIGHTWORK_POLISHING",
  "WINDOW_CLEANING",
  "WINDOW_RESTORATION",
  "GEAR_WELL_CLEANING",
  "DEICE_BOOT_CARE",
  "PRE_SALE_DETAIL",
  "POST_TRIP_CLEANUP",
  "AIRSHOW_DISPLAY_PREP",
  "CONDITION_INSPECTION_ONLY",
  "CUSTOM"
] as const;

export const serviceCategoryLabels: Record<(typeof serviceCategories)[number], string> = {
  EXTERIOR_WASH: "Exterior Wash",
  INTERIOR_REFRESH: "Interior Refresh",
  FULL_INTERIOR_DETAIL: "Full Interior Detail",
  FULL_EXTERIOR_DETAIL: "Full Exterior Detail",
  PAINT_DECONTAMINATION: "Paint Decontamination",
  PAINT_CORRECTION: "Paint Correction / Polish",
  CERAMIC_COATING: "Ceramic Coating",
  BRIGHTWORK_POLISHING: "Brightwork Polishing",
  WINDOW_CLEANING: "Window Cleaning",
  WINDOW_RESTORATION: "Window Restoration / Clarity",
  GEAR_WELL_CLEANING: "Gear Well Cleaning",
  DEICE_BOOT_CARE: "De-Ice Boot Care",
  PRE_SALE_DETAIL: "Pre-Sale Detail",
  POST_TRIP_CLEANUP: "Post-Trip Cleanup",
  AIRSHOW_DISPLAY_PREP: "Airshow / Display Prep",
  CONDITION_INSPECTION_ONLY: "Condition Inspection Only",
  CUSTOM: "Custom Service"
};

export const serviceVisitTypeLabels: Record<(typeof serviceVisitTypes)[number], string> = {
  INDIVIDUAL_SERVICE: "Individual Service",
  PROGRAM_VISIT: "Program Visit",
  FOLLOW_UP_SERVICE: "Follow-Up Service",
  INSPECTION_ONLY: "Inspection Only",
  WARRANTY_OR_TOUCHUP: "Warranty / Touch-Up"
};

export const relationshipLabels: Record<(typeof clientRelationshipTypes)[number], string> = {
  ACTIVE_NON_PROGRAM: "Active Non-Program",
  PROGRAM_ENROLLED: "Program Enrolled",
  PROSPECT: "Prospect",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived"
};

export const serviceTypes = [
  "Dry Wash",
  "Foam Wash",
  "Interior Wipedown",
  "Interior Deep Clean",
  "Window Cleaning",
  "Window Restoration",
  "Brightwork Polish",
  "Ceramic Coating",
  "Spray Ceramic Refresh",
  "Leather Clean/Condition",
  "Carpet Extraction",
  "Gear Well Cleaning",
  "De-Ice Boot Care",
  "Aircraft Disinsection",
  "Quick Turn",
  "ORBIT Visit",
  "MAINTAIN Visit",
  "RESET Service",
  "CLARITY Service"
] as const;

export const jobStatuses = ["DRAFT", "PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "REPORT_SENT", "CANCELED"] as const;
export const emailStatuses = ["NOT_SENT", "SENT", "FAILED"] as const;
export const recommendationPriorities = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export const recommendationStatuses = ["OPEN", "APPROVED", "DECLINED", "COMPLETED"] as const;
export const photoStages = ["BEFORE", "DURING", "AFTER", "CONCERN"] as const;
export const photoCategories = [
  "Exterior",
  "Interior",
  "Windows",
  "Brightwork",
  "Leading Edge",
  "Gear Wells",
  "De-Ice Boots",
  "Damage/Concern",
  "Other"
] as const;

export const conditionCategories = [
  "Exterior paint",
  "Bugs/carbon/oil contamination",
  "Leading edges",
  "Brightwork",
  "Acrylic windows",
  "Interior cabin",
  "Leather",
  "Carpet",
  "Lav/galley",
  "De-ice boots",
  "Gear wells"
] as const;

export const conditionCategoryInstructions: Record<(typeof conditionCategories)[number] | "Final Review", string> = {
  "Exterior paint": "Score the overall paint gloss, oxidation, staining, scratches, and visible finish condition.",
  "Bugs/carbon/oil contamination": "Score buildup of bugs, exhaust, oil residue, belly contamination, and staining.",
  "Leading edges": "Score wings, stabilizers, nacelles, inlets, and other leading-edge impact areas.",
  Brightwork: "Score polished metal shine, haze, oxidation, pitting, and staining.",
  "Acrylic windows": "Score clarity, scratches, haze, crazing, distortion, and visibility concerns.",
  "Interior cabin": "Score general cabin cleanliness, dust, fingerprints, sidewalls, tables, panels, and trim.",
  Leather: "Score leather cleanliness, condition, staining, creasing, dye transfer, and wear.",
  Carpet: "Score carpet cleanliness, staining, debris, mat condition, and traffic wear.",
  "Lav/galley": "Score cleanliness, odor, residue, fingerprints, surfaces, and presentation.",
  "De-ice boots": "Score boot cleanliness, staining, oxidation, cracking, and appearance.",
  "Gear wells": "Score grease, dirt, hydraulic residue, staining, and general cleanliness.",
  "Final Review": "Review all scores, notes, and uploaded photos before completing the condition documentation."
};

export const reportDisclaimer =
  "JetGlow documents visible cosmetic and condition-related findings only. This report is not an aircraft maintenance inspection, airworthiness determination, or return-to-service document. Any mechanical, structural, or airworthiness concerns should be reviewed by properly certificated maintenance personnel.";

export const scheduledServiceNotice =
  "Scheduled service times are estimates and may be adjusted due to aircraft availability, weather, airport access, operational needs, or changes requested by the client. JetGlow will coordinate any schedule changes directly with the client.";

export function prettyEnum(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
