import Link from "next/link";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { ButtonLink } from "@/components/Button";
import { SectionHeader } from "@/components/SectionHeader";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatStatus } from "@/lib/utils";
import {
  isDateInUpcomingFilter,
  normalizeUpcomingServiceFilter,
  type UpcomingServiceFilter,
  upcomingServiceFilters
} from "@/lib/upcoming-services";

type RecommendationRow = {
  id: string;
  title: string;
  description: string;
  serviceVisitId?: string | null;
  priority: string;
  recommendedServiceType?: string | null;
  dueDate: Date | null;
  status: string;
};

type UpcomingItem = {
  id: string;
  kind: "aircraft" | "recommendation";
  aircraft: {
    id: string;
    tailNumber: string;
    make: string;
    model: string;
    programType: string;
    recommendedServiceType?: string | null;
    lastServiceDate?: Date | null;
    nextRecommendedServiceDate?: Date | null;
    aircraftImageUrl?: string | null;
    client: { companyName: string };
  };
  dueDate: Date | null;
  recommendedServiceType?: string | null;
  title: string;
  summary?: string | null;
  priority?: string | null;
  source?: string | null;
  status: string;
};

export default async function RecommendationsPage({
  searchParams
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  await requireUser(["ADMIN", "TECHNICIAN"]);
  const { filter: rawFilter } = await searchParams;
  const filter = normalizeUpcomingServiceFilter(rawFilter);

  const aircraft = await prisma.aircraft.findMany({
    orderBy: { tailNumber: "asc" },
    include: {
      client: true,
      recommendations: { where: { status: filter === "completed" ? "COMPLETED" : "OPEN" }, orderBy: [{ priority: "desc" }, { dueDate: "asc" }] }
    }
  });

  const items = aircraft.flatMap((item) => upcomingItemsForAircraft(item, filter)).sort(compareUpcomingItems);
  const groupedItems = groupItemsByAircraft(items);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={filter === "upcoming" ? "Service Updates" : "Recommendations"}
        description="Formal follow-up recommendations and aircraft service reminders, ready for JetGlow to review and propose a client-approved service visit."
      />

      <nav className="flex flex-wrap gap-2">
        {upcomingServiceFilters.map((item) => (
          <Link
            key={item.value}
            href={`/recommendations?filter=${item.value}`}
            className={`rounded-md border px-3 py-2 text-sm font-semibold transition ${
              item.value === filter ? "border-black bg-black text-jet-gold" : "border-zinc-300 bg-white text-zinc-700 hover:border-jet-gold"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {groupedItems.length ? (
        <div className="grid gap-4">
          {groupedItems.map((group) => (
            <article key={group.aircraft.id} className="card p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <Link href={`/aircraft/${group.aircraft.id}`} className="min-w-0 flex-1">
                  <AircraftTitleHeader
                    aircraftImageUrl={group.aircraft.aircraftImageUrl}
                    tailNumber={group.aircraft.tailNumber}
                    make={group.aircraft.make}
                    model={group.aircraft.model}
                    clientName={group.aircraft.client.companyName}
                    subtitle={`${group.items.length} service update${group.items.length === 1 ? "" : "s"}`}
                    programType={group.aircraft.programType}
                    statusBadge={<span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">Next due {formatDate(group.nextDueDate)}</span>}
                    size="compact"
                  />
                </Link>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <ButtonLink href={`/service-visits/new?aircraftId=${group.aircraft.id}`} className="min-h-12">
                    Propose Service Visit
                  </ButtonLink>
                  <ButtonLink href={`/aircraft/${group.aircraft.id}`} variant="secondary" className="min-h-12">
                    View Aircraft
                  </ButtonLink>
                </div>
              </div>

              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <Metric label="Next due" value={formatDate(group.nextDueDate)} />
                <Metric label="Last service" value={formatDate(group.aircraft.lastServiceDate)} />
                <Metric label="Program" value={formatStatus(group.aircraft.programType)} />
                <Metric label="Client" value={group.aircraft.client.companyName} />
              </div>

              <div className="mt-5 divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-white">
                {group.items.map((item) => (
                  <Link key={item.id} href={`/aircraft/${item.aircraft.id}`} className="block p-4 transition hover:bg-zinc-50">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-zinc-950">{item.title}</p>
                          <span className="w-fit rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-zinc-800 ring-1 ring-amber-200">
                            {item.kind === "aircraft" ? "Aircraft Service Reminder" : "Open Recommendation"}
                          </span>
                        </div>
                        {item.summary ? <p className="mt-1 text-sm text-zinc-700">{item.summary}</p> : null}
                      </div>
                      <span className="w-fit rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">{formatStatus(item.status)}</span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
                      <Metric label="Due" value={formatDate(item.dueDate)} />
                      <Metric label="Service" value={item.recommendedServiceType || group.aircraft.recommendedServiceType || "Not specified"} />
                      <Metric label="Priority" value={item.priority || "Not set"} />
                      <Metric label="Source" value={sourceLabel(item)} />
                    </div>
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card p-6">
          <p className="font-semibold text-zinc-950">No upcoming recommended services are due in the next 30 days.</p>
          <p className="mt-2 text-sm text-zinc-600">Open recommendations may still exist outside the current filter.</p>
          <ButtonLink href="/recommendations?filter=all-open" variant="secondary" className="mt-4">
            View all open recommendations
          </ButtonLink>
        </div>
      )}
    </div>
  );
}

function upcomingItemsForAircraft(
  aircraft: UpcomingItem["aircraft"] & { recommendations: RecommendationRow[] },
  filter: UpcomingServiceFilter
) {
  const recommendationItems: UpcomingItem[] = aircraft.recommendations
    .filter((rec) => filter === "all-open" || filter === "completed" || isDateInUpcomingFilter(rec.dueDate, filter))
    .map((rec) => ({
      id: `recommendation-${rec.id}`,
      kind: "recommendation",
      aircraft,
      dueDate: rec.dueDate,
      recommendedServiceType: rec.recommendedServiceType,
      title: rec.title,
      summary: rec.description,
      priority: rec.priority,
      source: rec.serviceVisitId ? "Completed Service Visit" : "Formal Follow-Up Recommendation",
      status: rec.status
    }));

  const includeAircraftDate = filter !== "all-open" && filter !== "completed" && isDateInUpcomingFilter(aircraft.nextRecommendedServiceDate, filter);
  const aircraftDateItem: UpcomingItem[] = includeAircraftDate
    ? [
        {
          id: `aircraft-${aircraft.id}`,
          kind: "aircraft",
          aircraft,
          dueDate: aircraft.nextRecommendedServiceDate ?? null,
          recommendedServiceType: aircraft.recommendedServiceType ?? nextRecommendedServiceType(aircraft.recommendations),
          title: "Aircraft next recommended service",
          summary: "Aircraft profile next recommended service date is due in this filter window.",
          priority: null,
          status: "OPEN"
        }
      ]
    : [];

  return [...recommendationItems, ...aircraftDateItem];
}

function sourceLabel(item: UpcomingItem) {
  if (item.kind === "aircraft") return "Aircraft Service Reminder";
  return item.source ?? "Completed Service Visit";
}

function nextRecommendedServiceType(recommendations: RecommendationRow[]) {
  return recommendations.find((rec) => rec.recommendedServiceType)?.recommendedServiceType ?? null;
}

function compareUpcomingItems(a: UpcomingItem, b: UpcomingItem) {
  const aTime = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
  const bTime = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
  return aTime - bTime || a.aircraft.tailNumber.localeCompare(b.aircraft.tailNumber);
}

function groupItemsByAircraft(items: UpcomingItem[]) {
  const groups = new Map<string, { aircraft: UpcomingItem["aircraft"]; items: UpcomingItem[]; nextDueDate: Date | null }>();

  for (const item of items) {
    const existing = groups.get(item.aircraft.id);
    if (existing) {
      existing.items.push(item);
      existing.items.sort(compareUpcomingItems);
      existing.nextDueDate = earliestDueDate(existing.items);
    } else {
      groups.set(item.aircraft.id, { aircraft: item.aircraft, items: [item], nextDueDate: item.dueDate });
    }
  }

  return [...groups.values()].sort((a, b) => {
    const aTime = a.nextDueDate ? new Date(a.nextDueDate).getTime() : Number.MAX_SAFE_INTEGER;
    const bTime = b.nextDueDate ? new Date(b.nextDueDate).getTime() : Number.MAX_SAFE_INTEGER;
    return aTime - bTime || a.aircraft.tailNumber.localeCompare(b.aircraft.tailNumber);
  });
}

function earliestDueDate(items: UpcomingItem[]) {
  return items.find((item) => item.dueDate)?.dueDate ?? null;
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-zinc-50 p-3">
      <p className="label">{label}</p>
      <p className="mt-1 font-medium text-zinc-900">{value}</p>
    </div>
  );
}
