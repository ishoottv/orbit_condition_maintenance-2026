import { notFound } from "next/navigation";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { ButtonLink } from "@/components/Button";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isDateInUpcomingFilter } from "@/lib/upcoming-services";
import { formatDate, formatStatus } from "@/lib/utils";

export default async function AircraftDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["ADMIN", "TECHNICIAN"]);
  const { id } = await params;
  const aircraft = await prisma.aircraft.findUnique({
    where: { id },
    include: {
      client: true,
      serviceVisits: { orderBy: { date: "desc" }, include: { technician: true, conditionScores: { where: { inspectionPhase: "POST_INSPECTION" } } } },
      recommendations: { orderBy: [{ status: "asc" }, { dueDate: "asc" }] }
    }
  });
  if (!aircraft) notFound();
  const visibleVisits = aircraft.serviceVisits.filter((visit) => !visit.archivedAt && !visit.deletedAt);
  const activeVisits = visibleVisits.filter((visit) => visit.status === "IN_PROGRESS");
  const scheduledVisits = visibleVisits.filter((visit) => ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "DRAFT"].includes(visit.status));
  const completedVisits = visibleVisits.filter((visit) => visit.status === "COMPLETED" || visit.status === "REPORT_SENT").slice(0, 5);
  const upcomingRecommendation = aircraft.recommendations.find((rec) => rec.status === "OPEN" && isDateInUpcomingFilter(rec.dueDate, "next-30"));
  const hasUpcomingAircraftService = isDateInUpcomingFilter(aircraft.nextRecommendedServiceDate, "next-30");

  return (
    <div className="space-y-6">
      <AircraftTitleHeader
        aircraftImageUrl={aircraft.aircraftImageUrl}
        tailNumber={aircraft.tailNumber}
        make={aircraft.make}
        model={aircraft.model}
        clientName={aircraft.client.companyName}
        programType={aircraft.programType}
        size="large"
        actions={
          <>
            <ButtonLink href={`/service-visits/new?aircraftId=${aircraft.id}`} className="min-h-12 w-full sm:w-auto">
              Propose Service Visit
            </ButtonLink>
            <ButtonLink href={`/aircraft/${aircraft.id}/edit`} variant="secondary" className="min-h-12 w-full sm:w-auto">
              Edit aircraft
            </ButtonLink>
          </>
        }
      />
      {hasUpcomingAircraftService || upcomingRecommendation ? (
        <section className="card border-jet-gold p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-zinc-500">Upcoming Recommended Service</p>
              <h2 className="mt-1 text-xl font-semibold text-zinc-950">
                {upcomingRecommendation?.recommendedServiceType || "Aircraft service review"} due {formatDate(upcomingRecommendation?.dueDate ?? aircraft.nextRecommendedServiceDate)}
              </h2>
              <p className="mt-2 text-sm text-zinc-700">
                {upcomingRecommendation?.description || "This aircraft has a next recommended service date due within the next 30 days."}
              </p>
            </div>
            <ButtonLink href={`/service-visits/new?aircraftId=${aircraft.id}`} className="min-h-12 w-full sm:w-auto">
              Propose Service Visit
            </ButtonLink>
          </div>
        </section>
      ) : null}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-1">
          <h2 className="text-lg font-semibold">Profile</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Program" value={aircraft.programType} />
            <Row label="Relationship" value={formatStatus(aircraft.clientRelationshipType)} />
            <Row label="Usage profile" value={formatStatus(aircraft.usageProfile)} />
            <Row label="Hangar status" value={formatStatus(aircraft.hangarStatus)} />
            <Row label="Year" value={aircraft.year?.toString()} />
            <Row label="Serial number" value={aircraft.serialNumber} />
            <Row label="Base airport" value={aircraft.baseAirport} />
            <Row label="Hangar/location" value={aircraft.hangarLocationNotes} />
            <Row label="Ceramic coating" value={aircraft.ceramicCoatingStatus} />
            <Row label="Last service" value={formatDate(aircraft.lastServiceDate)} />
            <Row label="Recommended Next Service" value={formatDate(aircraft.nextRecommendedServiceDate)} />
            <Row label="Recommended service type" value={aircraft.recommendedServiceType} />
            <Row label="Recommended interval" value={aircraft.recommendedServiceIntervalDays ? `${aircraft.recommendedServiceIntervalDays} days` : null} />
            <Row label="Jobber client ID" value={aircraft.jobberClientId} />
            <Row label="Notes" value={aircraft.notes} />
          </dl>
        </div>
        <div className="card p-5 lg:col-span-2">
          <h2 className="text-lg font-semibold">Condition History</h2>
          <div className="mt-4 divide-y divide-zinc-200">
            {visibleVisits.length ? (
              visibleVisits.map((visit) => {
              const scoredCategories = visit.conditionScores.filter((score) => !score.notApplicable);
              const average =
                scoredCategories.length > 0
                  ? Math.round(scoredCategories.reduce((total, score) => total + score.score, 0) / scoredCategories.length)
                  : null;
              return (
                <a key={visit.id} href={`/service-visits/${visit.id}`} className="block py-3">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <p className="font-medium text-zinc-950">{visit.serviceTypes.join(", ") || "Service visit"}</p>
                    <p className="text-sm text-zinc-500">{formatDate(visit.date)}</p>
                  </div>
                  <p className="text-sm text-zinc-600">
                    {formatStatus(visit.status)} {average ? `- Average score ${average}/10` : ""}
                  </p>
                  {visit.conditionScores.some((score) => checklistItems(score.conditionChecklistItems).length) ? (
                    <p className="mt-1 text-sm text-zinc-600">
                      Observed: {visit.conditionScores.flatMap((score) => checklistItems(score.conditionChecklistItems)).slice(0, 8).join(", ")}
                    </p>
                  ) : null}
                </a>
              );
              })
            ) : (
              <p className="py-3 text-sm text-zinc-600">No service visits have been created for this aircraft yet.</p>
            )}
          </div>
        </div>
      </section>
      <section className="grid gap-4 lg:grid-cols-3">
        <VisitGroup title="Active service visits" visits={activeVisits} empty="No active service visits." />
        <VisitGroup title="Proposed / scheduled visits" visits={scheduledVisits} empty="No proposed or scheduled visits." />
        <VisitGroup title="Recent completed visits" visits={completedVisits} empty="No completed visits yet." />
      </section>
      <section className="card p-5">
        <h2 className="text-lg font-semibold">Recommendations</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {aircraft.recommendations.map((rec) => (
            <div key={rec.id} className="rounded-md border border-zinc-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium text-zinc-950">{rec.title}</p>
                <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold">{rec.priority}</span>
              </div>
              <p className="mt-2 text-sm text-zinc-600">{rec.description}</p>
              <p className="mt-3 text-xs font-medium text-zinc-500">
                {rec.status} - Due {formatDate(rec.dueDate)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

type AircraftVisit = {
  id: string;
  date: Date;
  serviceTypes: string[];
  status: string;
  serviceLocation: string;
  archivedAt?: Date | null;
  deletedAt?: Date | null;
};

function VisitGroup({ title, visits, empty }: { title: string; visits: AircraftVisit[]; empty: string }) {
  return (
    <div className="card p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-4 space-y-3">
        {visits.length ? (
          visits.map((visit) => (
            <a key={visit.id} href={`/service-visits/${visit.id}`} className="block rounded-md border border-zinc-200 p-4 transition hover:border-jet-gold">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium text-zinc-950">{visit.serviceTypes.join(", ") || "Service visit"}</p>
                <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">{formatStatus(visit.status)}</span>
              </div>
              <p className="mt-2 text-sm text-zinc-600">{formatDate(visit.date)}</p>
              <p className="mt-1 text-sm text-zinc-500">{visit.serviceLocation || "Location not set"}</p>
            </a>
          ))
        ) : (
          <p className="text-sm text-zinc-600">{empty}</p>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="mt-1 text-zinc-800">{value || "Not set"}</dd>
    </div>
  );
}

function checklistItems(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}
