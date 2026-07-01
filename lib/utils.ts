import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(value?: Date | string | null) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(value));
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

const statusLabels: Record<string, string> = {
  DRAFT: "Draft",
  ACTIVE_NON_PROGRAM: "Active Non-Program",
  PROGRAM_ENROLLED: "Program Enrolled",
  PROSPECT: "Prospect",
  INACTIVE: "Inactive",
  LOW_USE: "Low Use",
  STANDARD: "Standard",
  HIGH_USE: "High Use",
  CHARTER: "Charter",
  FLIGHT_DEPARTMENT: "Flight Department",
  EMS: "EMS",
  UTILITY: "Utility",
  OUTDOOR_STORED: "Outdoor Stored",
  HANGARED: "Hangared",
  OUTDOOR: "Outdoor",
  MIXED: "Mixed",
  UNKNOWN: "Unknown",
  INDIVIDUAL_SERVICE: "Individual Service",
  PROGRAM_VISIT: "Program Visit",
  FOLLOW_UP_SERVICE: "Follow-Up Service",
  INSPECTION_ONLY: "Inspection Only",
  WARRANTY_OR_TOUCHUP: "Warranty / Touch-Up",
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
  CUSTOM: "Custom Service",
  PENDING_CLIENT_APPROVAL: "Pending Client Approval",
  CHANGE_REQUESTED: "Change Requested",
  SCHEDULED: "Scheduled",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  REPORT_SENT: "Report Sent",
  CANCELED: "Canceled",
  ARCHIVED: "Archived",
  DELETED: "Deleted",
  NOT_SENT: "Not Sent",
  SENT: "Sent",
  FAILED: "Failed",
  CONFIRMED: "Confirmed",
  APPROVED: "Approved",
  OPEN: "Open",
  DECLINED: "Declined"
};

export function formatStatus(value?: string | null) {
  if (!value) return "Not set";
  return statusLabels[value] ?? value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
