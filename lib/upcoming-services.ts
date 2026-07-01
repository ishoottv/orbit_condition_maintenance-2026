export type UpcomingServiceFilter = "upcoming" | "overdue" | "next-7" | "next-30" | "all-open" | "completed";

export const upcomingServiceFilters: { value: UpcomingServiceFilter; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "overdue", label: "Overdue" },
  { value: "next-7", label: "Due in 7 days" },
  { value: "next-30", label: "Due in 30 days" },
  { value: "all-open", label: "All open recommendations" },
  { value: "completed", label: "Completed" }
];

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
  const dueDate = startOfDay(new Date(date));
  const today = startOfDay(now);
  const in7Days = addDays(today, 7);
  const in30Days = addDays(today, 30);

  if (filter === "overdue") return dueDate < today;
  if (filter === "next-7") return dueDate >= today && dueDate <= in7Days;
  if (filter === "next-30" || filter === "upcoming") return dueDate >= today && dueDate <= in30Days;
  return true;
}
