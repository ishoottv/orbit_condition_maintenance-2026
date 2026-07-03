export type UpcomingServiceFilter = "upcoming" | "overdue" | "next-7" | "next-30" | "all-open" | "completed";

export const upcomingServiceFilters: { value: UpcomingServiceFilter; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "overdue", label: "Overdue" },
  { value: "next-7", label: "Due in 7 days" },
  { value: "next-30", label: "Due in 30 days" },
  { value: "all-open", label: "All open recommendations" },
  { value: "completed", label: "Completed" }
];

const businessTimeZone = "America/Chicago";

export function normalizeUpcomingServiceFilter(value?: string | string[] | null): UpcomingServiceFilter {
  const filter = Array.isArray(value) ? value[0] : value;
  const aliases: Record<string, UpcomingServiceFilter> = {
    open: "all-open",
    "due-7": "next-7",
    "due-30": "next-30"
  };
  const normalized = filter ? aliases[filter] ?? filter : filter;
  return upcomingServiceFilters.some((item) => item.value === normalized) ? (normalized as UpcomingServiceFilter) : "upcoming";
}

export function startOfDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

export function addDays(value: Date, days: number) {
  const date = startOfDay(value);
  date.setDate(date.getDate() + days);
  return date;
}

export function isDateInUpcomingFilter(date: Date | string | null | undefined, filter: UpcomingServiceFilter, now = new Date()) {
  if (!date) return false;
  const dueDate = businessDateKey(date);
  const today = businessDateKey(now);
  const in7Days = addBusinessDaysKey(today, 7);
  const in30Days = addBusinessDaysKey(today, 30);

  if (filter === "overdue") return dueDate < today;
  if (filter === "next-7") return dueDate >= today && dueDate <= in7Days;
  if (filter === "next-30" || filter === "upcoming") return dueDate >= today && dueDate <= in30Days;
  return true;
}

export function businessDateKey(value: Date | string, timeZone = businessTimeZone) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

function addBusinessDaysKey(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number);
  return businessDateKey(new Date(Date.UTC(year, month - 1, day + days, 12)));
}
