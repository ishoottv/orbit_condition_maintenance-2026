import { describe, expect, it } from "vitest";
import { businessDateKey, isDateInUpcomingFilter, normalizeUpcomingServiceFilter } from "@/lib/upcoming-services";

const today = new Date(2026, 5, 30, 12);

describe("upcoming recommended service filters", () => {
  it("includes dates due today or in the next 30 days for upcoming", () => {
    expect(isDateInUpcomingFilter(new Date(2026, 5, 30), "upcoming", today)).toBe(true);
    expect(isDateInUpcomingFilter(new Date(2026, 6, 30), "upcoming", today)).toBe(true);
    expect(isDateInUpcomingFilter(new Date(2026, 6, 31), "upcoming", today)).toBe(false);
  });

  it("separates overdue from future work", () => {
    expect(isDateInUpcomingFilter(new Date(2026, 5, 29), "overdue", today)).toBe(true);
    expect(isDateInUpcomingFilter(new Date(2026, 5, 30), "overdue", today)).toBe(false);
  });

  it("uses America/Chicago business dates so due today is not overdue", () => {
    const chicagoNow = new Date("2026-07-02T15:00:00.000Z");
    expect(businessDateKey(chicagoNow)).toBe("2026-07-02");
    expect(isDateInUpcomingFilter("2026-07-02", "overdue", chicagoNow)).toBe(false);
    expect(isDateInUpcomingFilter("2026-07-01", "overdue", chicagoNow)).toBe(true);
  });

  it("supports 7-day and 30-day filter windows", () => {
    expect(isDateInUpcomingFilter(new Date(2026, 6, 7), "next-7", today)).toBe(true);
    expect(isDateInUpcomingFilter(new Date(2026, 6, 8), "next-7", today)).toBe(false);
    expect(isDateInUpcomingFilter(new Date(2026, 6, 30), "next-30", today)).toBe(true);
  });

  it("normalizes invalid filters to upcoming", () => {
    expect(normalizeUpcomingServiceFilter("overdue")).toBe("overdue");
    expect(normalizeUpcomingServiceFilter("open")).toBe("all-open");
    expect(normalizeUpcomingServiceFilter("due-7")).toBe("next-7");
    expect(normalizeUpcomingServiceFilter("due-30")).toBe("next-30");
    expect(normalizeUpcomingServiceFilter("completed")).toBe("completed");
    expect(normalizeUpcomingServiceFilter("unknown")).toBe("upcoming");
    expect(normalizeUpcomingServiceFilter(undefined)).toBe("upcoming");
  });
});
