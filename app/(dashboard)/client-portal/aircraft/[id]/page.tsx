import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { ButtonLink } from "@/components/Button";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isDateInUpcomingFilter } from "@/lib/upcoming-services";
import { formatDate, formatStatus } from "@/lib/utils";

export default async function ClientPortalAircraftPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN", "TECHNICIAN", "CLIENT_VIEWER"]);
  const { id } = await params;
  const aircraft = await prisma.aircraft.findUnique({
    where: { id },
    include: {
      client: true,
      serviceVisits: {
        where: {
          archivedAt: null,
          deletedAt: null,
          status: { in: ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "CANCELED", "COMPLETED", "REPORT_SENT"] }
        },
        orderBy: { date: "desc" },
        include: {
          conditionScores: {
            where: { inspectionPhase: "POST_INSPECTION" },
            include: {
              photos: { where: { clientVisible: true }, orderBy: [{ stage: "asc" }, { createdAt: "asc" }] }
            }
          },
          photos: { where: { clientVisible: true, conditionScoreId: null }, orderBy: [{ stage: "asc" }, { createdAt: "asc" }] },
          reports: true
        }
      },
      recommendations: { where: { status: "OPEN", clientVisible: true }, orderBy: { dueDate: "asc" } }
    }
  });

  if (!aircraft) notFound();
  if (user.role === "CLIENT_VIEWER" && aircraft.clientId !== user.clientId) notFound();

  const scheduledVisits = aircraft.serviceVisits.filter((visit) => ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "CANCELED"].includes(visit.status));
  const completedReports = aircraft.serviceVisits
    .filter((visit) => visit.status === "COMPLETED" || visit.status === "REPORT_SENT")
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const [latestReport, ...historicalReports] = completedReports;
  const upcomingItems = clientUpcomingItems(aircraft);
  const selectedPhotos = completedReports.flatMap((visit) => visit.photos.slice(0, 4)).slice(0, 8);

  return (
    <div className="space-y-6">
      <ButtonLink href="/client-portal" variant="secondary" className="w-fit">
        Back to Client Portal
      </ButtonLink>

      <AircraftTitleHeader
        aircraftImageUrl={aircraft.aircraftImageUrl}
        tailNumber={aircraft.tailNumber}
        make={aircraft.make}
        model={aircraft.model}
        clientName={aircraft.client.companyName}
        programType={aircraft.programType}
        size="large"
      />

      <section className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Completed Reports" value={`${completedReports.length}`} />
        <MetricCard label="Scheduled / Approval Items" value={`${scheduledVisits.length}`} />
        <MetricCard label="Service Updates" value={`${upcomingItems.length}`} />
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-semibold text-zinc-950">Aircraft Information</h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <PortalMetric label="Tail number" value={aircraft.tailNumber} />
          <PortalMetric label="Aircraft" value={`${aircraft.make} ${aircraft.model}`} />
          <PortalMetric label="Program" value={formatStatus(aircraft.programType)} />
          <PortalMetric label="Last service" value={formatDate(aircraft.lastServiceDate)} />
          <PortalMetric label="Recommended Next Service" value={formatDate(aircraft.nextRecommendedServiceDate)} />
          <PortalMetric label="Recommended service type" value={aircraft.recommendedServiceType || "Not specified"} />
        </dl>
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-semibold text-zinc-950">Service Updates</h2>
        <div className="mt-4 space-y-3">
          {upcomingItems.length ? (
            upcomingItems.map((item) => (
              <div key={item.id} className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-zinc-950">{item.title}</h3>
                      <span className="w-fit rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-zinc-800 ring-1 ring-amber-200">
                        {item.kind === "aircraft" ? "Aircraft Service Reminder" : "Open Recommendation"}
                      </span>
                    </div>
                    {item.summary ? <p className="mt-1 text-sm text-zinc-700">{item.summary}</p> : null}
                  </div>
                  <span className="w-fit rounded-full bg-white px-2 py-1 text-xs font-semibold text-zinc-700 shadow-sm ring-1 ring-zinc-200">
                    {formatStatus(item.status)}
                  </span>
                </div>
                <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <PortalMetric label="Due date" value={formatDate(item.dueDate)} />
                  <PortalMetric label="Recommended Next Service" value={item.recommendedServiceType || "Not specified"} />
                  <PortalMetric label="Priority" value={item.priority || "Not set"} />
                  <PortalMetric label="Source" value={item.kind === "aircraft" ? "Aircraft Service Reminder" : "Completed Service Visit"} />
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-zinc-600">No upcoming recommended services are due in the next 30 days.</p>
          )}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-semibold text-zinc-950">Scheduled Services</h2>
        <div className="mt-3 divide-y divide-zinc-200">
          {scheduledVisits.length ? (
            scheduledVisits.map((visit) => (
              <div key={visit.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-zinc-950">{formatDate(visit.date)}</p>
                  <p className="mt-1 text-sm text-zinc-600">{visit.serviceTypes.join(", ") || "Scheduled service"}</p>
                  <p className="mt-1 text-sm text-zinc-600">{visit.serviceLocation || "Location not set"}</p>
                </div>
                <div className="flex flex-col gap-2 sm:items-end">
                  <span className="w-fit rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold">{formatStatus(visit.status)}</span>
                  {canShowScheduledConfirmation(visit.status) ? (
                    <ButtonLink href={`/api/service-visits/${visit.id}/scheduled-confirmation/pdf`} variant="secondary" className="gap-2">
                      <Download className="h-4 w-4" />
                      Confirmation PDF
                    </ButtonLink>
                  ) : null}
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-zinc-600">No scheduled services are currently listed.</p>
          )}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-semibold text-zinc-950">Completed Reports</h2>
        {latestReport ? (
          <div className="mt-3 space-y-3">
            <ClientReportCard visit={latestReport} aircraft={aircraft} featured />
            {historicalReports.length ? (
              <details className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
                <summary className="cursor-pointer list-none rounded-md bg-white px-4 py-3 text-center text-sm font-semibold text-zinc-950 shadow-sm ring-1 ring-zinc-200">
                  View Historical Reports ({historicalReports.length})
                </summary>
                <div className="mt-3 divide-y divide-zinc-200">
                  {historicalReports.map((visit) => (
                    <ClientReportCard key={visit.id} visit={visit} aircraft={aircraft} />
                  ))}
                </div>
              </details>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-sm text-zinc-600">No completed reports yet.</p>
        )}
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-semibold text-zinc-950">Selected Photos</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {selectedPhotos.length ? (
            selectedPhotos.map((photo) => (
              <a key={photo.id} href={photo.publicUrl ?? "#"} className="overflow-hidden rounded-md border border-zinc-200 bg-white" target="_blank" rel="noreferrer">
                {photo.publicUrl ? (
                  <div
                    aria-label={photo.caption || `${photo.stage} ${photo.category}`}
                    className="h-36 bg-zinc-100 bg-cover bg-center"
                    style={{ backgroundImage: `url("${photo.publicUrl}")` }}
                  />
                ) : null}
                <div className="p-3 text-sm">
                  <p className="font-semibold text-zinc-950">
                    {photo.stage} - {photo.category}
                  </p>
                  <p className="mt-1 text-zinc-600">{photo.caption || photo.storagePath}</p>
                </div>
              </a>
            ))
          ) : (
            <p className="text-sm text-zinc-600">No client-visible photos are available yet.</p>
          )}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-semibold text-zinc-950">Open Recommendations</h2>
        <div className="mt-3 space-y-2">
          {aircraft.recommendations.length ? (
            aircraft.recommendations.map((rec) => (
              <div key={rec.id} className="rounded-md border border-zinc-200 p-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-zinc-950">{rec.title}</p>
                  <span className="text-xs font-semibold text-zinc-500">{rec.priority}</span>
                </div>
                <p className="mt-1 text-zinc-600">{rec.description}</p>
                <p className="mt-2 text-xs text-zinc-500">Due {formatDate(rec.dueDate)}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-zinc-600">No open recommendations.</p>
          )}
        </div>
      </section>
    </div>
  );
}

type ClientPortalAircraft = {
  id: string;
  nextRecommendedServiceDate?: Date | null;
  recommendedServiceType?: string | null;
  recommendations: {
    id: string;
    title: string;
    description: string;
    priority: string;
    recommendedServiceType?: string | null;
    dueDate: Date | null;
    status: string;
  }[];
};

type ClientReportAircraft = {
  aircraftImageUrl?: string | null;
  tailNumber: string;
  make: string;
  model: string;
};

type ClientReportVisit = {
  id: string;
  date: Date;
  status: string;
  serviceTypes: string[];
  conditionScores: {
    category: string;
    score: number;
    notApplicable: boolean;
    conditionChecklistItems?: unknown;
    photos: { id: string }[];
  }[];
};

function clientUpcomingItems(aircraft: ClientPortalAircraft) {
  const recommendationItems = aircraft.recommendations
    .filter((rec) => isDateInUpcomingFilter(rec.dueDate, "next-30"))
    .map((rec) => ({
      id: `recommendation-${rec.id}`,
      kind: "recommendation" as const,
      title: rec.title,
      summary: rec.description,
      dueDate: rec.dueDate,
      recommendedServiceType: rec.recommendedServiceType,
      priority: rec.priority,
      status: rec.status
    }));

  const aircraftDateItem = isDateInUpcomingFilter(aircraft.nextRecommendedServiceDate, "next-30")
    ? [
        {
          id: `aircraft-${aircraft.id}`,
          kind: "aircraft" as const,
          title: "Aircraft next recommended service",
          summary: `Based on the aircraft condition and the service performed, JetGlow recommends the next appearance maintenance visit by ${formatDate(aircraft.nextRecommendedServiceDate)}.`,
          dueDate: aircraft.nextRecommendedServiceDate ?? null,
          recommendedServiceType: aircraft.recommendedServiceType ?? recommendationItems.find((item) => item.recommendedServiceType)?.recommendedServiceType ?? null,
          priority: null,
          status: "OPEN"
        }
      ]
    : [];

  return [...recommendationItems, ...aircraftDateItem].sort((a, b) => {
    const aTime = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
    const bTime = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
    return aTime - bTime;
  });
}

function ClientReportCard({ visit, aircraft, featured = false }: { visit: ClientReportVisit; aircraft: ClientReportAircraft; featured?: boolean }) {
  const scoredCategories = visit.conditionScores.filter((score) => !score.notApplicable);
  const average =
    scoredCategories.length > 0
      ? Math.round(scoredCategories.reduce((sum, score) => sum + score.score, 0) / scoredCategories.length)
      : null;
  const photoCount = visit.conditionScores.reduce((sum, score) => sum + score.photos.length, 0);
  const observedFindings = visit.conditionScores.flatMap((score) => checklistItems(score.conditionChecklistItems)).slice(0, 8);
  const notApplicableCategories = visit.conditionScores.filter((score) => score.notApplicable).map((score) => score.category).slice(0, 6);

  return (
    <div className={featured ? "rounded-md border border-jet-gold bg-amber-50/40 p-3" : "py-3"}>
      {featured ? <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-600">Most Recent Report</p> : null}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <AircraftTitleHeader
          aircraftImageUrl={aircraft.aircraftImageUrl}
          tailNumber={aircraft.tailNumber}
          make={aircraft.make}
          model={aircraft.model}
          subtitle={`${formatDate(visit.date)} - ${visit.serviceTypes.join(", ") || "Completed report"}${average ? ` - Avg ${average}/10` : ""}`}
          statusBadge={<span className="w-fit rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold">{formatStatus(visit.status)}</span>}
          size="compact"
        />
        <ButtonLink href={`/api/reports/${visit.id}/pdf?phase=pre`} variant="secondary" className="gap-2">
          <Download className="h-4 w-4" />
          Pre PDF
        </ButtonLink>
        <ButtonLink href={`/api/reports/${visit.id}/pdf?phase=post`} variant="secondary" className="gap-2">
          <Download className="h-4 w-4" />
          Post PDF
        </ButtonLink>
        <ButtonLink href={`/api/reports/${visit.id}/pdf?phase=combined`} className="gap-2">
          <Download className="h-4 w-4" />
          Final PDF
        </ButtonLink>
      </div>
      <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
        <PortalMetric label="Condition categories" value={`${visit.conditionScores.length}`} />
        <PortalMetric label="Average score" value={average ? `${average}/10` : "N/A"} />
        <PortalMetric label="Report photos" value={`${photoCount}`} />
      </div>
      {observedFindings.length ? (
        <p className="mt-3 text-sm text-zinc-700">
          <span className="font-semibold text-zinc-950">Observed findings:</span> {observedFindings.join(", ")}
        </p>
      ) : null}
      {notApplicableCategories.length ? (
        <p className="mt-2 text-sm text-zinc-600">
          <span className="font-semibold text-zinc-950">N/A categories:</span> {notApplicableCategories.join(", ")}
        </p>
      ) : null}
    </div>
  );
}

function checklistItems(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

function canShowScheduledConfirmation(status: string) {
  return ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "REPORT_SENT"].includes(status);
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-2xl font-semibold text-zinc-950">{value}</p>
      <p className="mt-1 text-sm text-zinc-600">{label}</p>
    </div>
  );
}

function PortalMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="mt-1 text-zinc-800">{value}</dd>
    </div>
  );
}
