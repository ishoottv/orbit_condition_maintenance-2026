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

  return (
    <div className="space-y-6">
      <SectionHeader
        title={filter === "upcoming" ? "Upcoming Recommended Services" : "Recommendations"}
        description="Aircraft and open recommendations due soon, ready for JetGlow to review and propose a client-approved service visit."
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

      {items.length ? (
        <div className="grid gap-4">
          {items.map((item) => (
            <article key={item.id} className="card p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <Link href={`/aircraft/${item.aircraft.id}`} className="min-w-0 flex-1">
                  <AircraftTitleHeader
                    aircraftImageUrl={item.aircraft.aircraftImageUrl}
                    tailNumber={item.aircraft.tailNumber}
                    make={item.aircraft.make}
                    model={item.aircraft.model}
                    clientName={item.aircraft.client.companyName}
                    subtitle={item.title}
                    programType={item.aircraft.programType}
                    statusBadge={<span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">{formatStatus(item.status)}</span>}
                    size="compact"
                  />
                </Link>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <ButtonLink href={`/service-visits/new?aircraftId=${item.aircraft.id}`} className="min-h-12">
                    Propose Service Visit
                  </ButtonLink>
                  <ButtonLink href={`/aircraft/${item.aircraft.id}`} variant="secondary" className="min-h-12">
                    View Aircraft
                  </ButtonLink>
                </div>
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
                <Metric label="Recommended Next Service" value={formatDate(item.dueDate)} />
                <Metric label="Recommended service" value={item.recommendedServiceType || "Not specified"} />
                <Metric label="Priority" value={item.priority || "Not set"} />
                <Metric label="Last service" value={formatDate(item.aircraft.lastServiceDate)} />
                <Metric label="Program" value={formatStatus(item.aircraft.programType)} />
              </div>
              {item.summary ? <p className="mt-4 text-sm text-zinc-700">{item.summary}</p> : null}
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

function nextRecommendedServiceType(recommendations: RecommendationRow[]) {
  return recommendations.find((rec) => rec.recommendedServiceType)?.recommendedServiceType ?? null;
}

function compareUpcomingItems(a: UpcomingItem, b: UpcomingItem) {
  const aTime = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
  const bTime = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
  return aTime - bTime || a.aircraft.tailNumber.localeCompare(b.aircraft.tailNumber);
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-zinc-50 p-3">
      <p className="label">{label}</p>
      <p className="mt-1 font-medium text-zinc-900">{value}</p>
    </div>
  );
}
