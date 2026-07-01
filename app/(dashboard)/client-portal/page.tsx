import { revalidatePath } from "next/cache";
import { Download } from "lucide-react";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { Button, ButtonLink } from "@/components/Button";
import { SectionHeader } from "@/components/SectionHeader";
import { requireUser } from "@/lib/auth";
import { canClientApproveVisit, canClientRequestVisitChange, clientPortalClientWhere } from "@/lib/access-control";
import { prisma } from "@/lib/prisma";
import { isDateInUpcomingFilter } from "@/lib/upcoming-services";
import { formatDate, formatStatus } from "@/lib/utils";

export default async function ClientPortalPage() {
  const user = await requireUser(["ADMIN", "TECHNICIAN", "CLIENT_VIEWER"]);
  const clientWhere = clientPortalClientWhere(user);
  const clients = await prisma.client.findMany({
    where: clientWhere,
    orderBy: { companyName: "asc" },
    include: {
      aircraft: {
        orderBy: { tailNumber: "asc" },
        include: {
          serviceVisits: {
            where: { archivedAt: null, deletedAt: null, status: { in: ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "CANCELED", "COMPLETED", "REPORT_SENT"] } },
            orderBy: { date: "desc" },
            include: {
              conditionScores: {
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
      }
    }
  });

  async function approveVisit(formData: FormData) {
    "use server";
    const approver = await requireUser(["CLIENT_VIEWER"]);
    const visitId = String(formData.get("visitId"));
    const visit = await prisma.serviceVisit.findUnique({ where: { id: visitId } });
    if (!canClientApproveVisit(approver, visit)) throw new Error("Forbidden");
    const approvedAt = new Date();
    await prisma.serviceVisit.update({
      where: { id: visitId },
      data: {
        status: "SCHEDULED",
        approvedByUserId: approver.id,
        approvedAt,
        scheduledConfirmationEmailStatus: "NOT_SENT"
      }
    });
    await prisma.calendarEvent.update({
      where: { serviceVisitId: visitId },
      data: {
        status: "CONFIRMED",
        approvalStatus: "APPROVED",
        confirmedAt: approvedAt,
        clientApprovedAt: approvedAt,
        clientApprovalRequired: false
      }
    }).catch(() => undefined);
    await prisma.report.upsert({
      where: { id: `scheduled-confirmation-${visitId}` },
      update: { title: "JetGlow Scheduled Service Confirmation" },
      create: {
        id: `scheduled-confirmation-${visitId}`,
        serviceVisitId: visitId,
        title: "JetGlow Scheduled Service Confirmation"
      }
    });
    revalidatePath("/client-portal");
  }

  async function requestChange(formData: FormData) {
    "use server";
    const requester = await requireUser(["CLIENT_VIEWER"]);
    const visitId = String(formData.get("visitId"));
    const message = String(formData.get("requestedChangeMessage") ?? "").trim();
    if (!message) throw new Error("Please include a change request message.");
    const visit = await prisma.serviceVisit.findUnique({ where: { id: visitId } });
    if (!canClientRequestVisitChange(requester, visit)) throw new Error("Forbidden");
    const requestedChangeAt = new Date();
    await prisma.serviceVisit.update({
      where: { id: visitId },
      data: {
        status: "CHANGE_REQUESTED",
        requestedChangeByUserId: requester.id,
        requestedChangeAt,
        requestedChangeMessage: message
      }
    });
    await prisma.calendarEvent.update({
      where: { serviceVisitId: visitId },
      data: {
        status: "CHANGE_REQUESTED",
        approvalStatus: "CHANGE_REQUESTED",
        clientApprovalRequired: true
      }
    }).catch(() => undefined);
    revalidatePath("/client-portal");
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Client Portal" description="Read-only aircraft service approvals, schedule confirmations, completed reports, and visible recommendations." />
      {clients.map((client) => (
        <section key={client.id} className="space-y-4">
          {user.role !== "CLIENT_VIEWER" ? <h2 className="text-xl font-semibold">{client.companyName}</h2> : null}
          <section id="recommendations" className="card scroll-mt-24 p-5">
            <h2 className="text-xl font-semibold text-zinc-950">Service Approvals</h2>
            <PortalVisitGroup
              title="Needs Approval"
              visits={client.aircraft.flatMap((aircraft) => aircraft.serviceVisits.filter((visit) => visit.status === "PENDING_CLIENT_APPROVAL").map((visit) => ({ ...visit, aircraft })))}
              approveVisit={approveVisit}
              requestChange={requestChange}
              allowActions={user.role === "CLIENT_VIEWER"}
            />
            <PortalVisitGroup
              title="Change Requested"
              visits={client.aircraft.flatMap((aircraft) => aircraft.serviceVisits.filter((visit) => visit.status === "CHANGE_REQUESTED").map((visit) => ({ ...visit, aircraft })))}
            />
            <PortalVisitGroup
              title="Scheduled"
              visits={client.aircraft.flatMap((aircraft) => aircraft.serviceVisits.filter((visit) => visit.status === "SCHEDULED").map((visit) => ({ ...visit, aircraft })))}
            />
            <PortalVisitGroup
              title="Canceled"
              visits={client.aircraft.flatMap((aircraft) => aircraft.serviceVisits.filter((visit) => visit.status === "CANCELED").map((visit) => ({ ...visit, aircraft })))}
            />
          </section>
          <section className="card p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-zinc-950">Upcoming Recommended Services</h2>
                <p className="mt-1 text-sm text-zinc-600">Recommended appearance and preservation care due in the next 30 days.</p>
              </div>
              {user.role === "CLIENT_VIEWER" ? (
                <ButtonLink href={`mailto:${client.email}?subject=JetGlow scheduling request`} variant="secondary">
                  Request Scheduling
                </ButtonLink>
              ) : null}
            </div>
            <div className="mt-4 grid gap-3">
              {client.aircraft.flatMap((aircraft) => clientUpcomingItems(aircraft)).length ? (
                client.aircraft.flatMap((aircraft) => clientUpcomingItems(aircraft)).map((item) => (
                  <article key={item.id} className="rounded-md border border-zinc-200 p-4">
                    <AircraftTitleHeader
                      aircraftImageUrl={item.aircraft.aircraftImageUrl}
                      tailNumber={item.aircraft.tailNumber}
                      make={item.aircraft.make}
                      model={item.aircraft.model}
                      subtitle={item.title}
                      programType={item.aircraft.programType}
                      statusBadge={<span className="w-fit rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold">{formatStatus(item.status)}</span>}
                      size="compact"
                    />
                    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                      <PortalMetric label="Due date" value={formatDate(item.dueDate)} />
                      <PortalMetric label="Recommended Next Service" value={item.recommendedServiceType || "Not specified"} />
                      <PortalMetric label="Priority" value={item.priority || "Not set"} />
                    </div>
                    {item.summary ? <p className="mt-3 text-sm text-zinc-700">{item.summary}</p> : null}
                  </article>
                ))
              ) : (
                <p className="text-sm text-zinc-600">No upcoming recommended services are due in the next 30 days.</p>
              )}
            </div>
          </section>
          <div id="aircraft" className="grid scroll-mt-24 gap-4 lg:grid-cols-2">
            {client.aircraft.map((aircraft) => (
              <article key={aircraft.id} className="card p-5">
                <AircraftTitleHeader
                  aircraftImageUrl={aircraft.aircraftImageUrl}
                  tailNumber={aircraft.tailNumber}
                  make={aircraft.make}
                  model={aircraft.model}
                  programType={aircraft.programType}
                  size="standard"
                />
                <div id="reports" className="mt-5 scroll-mt-24">
                  <h4 className="font-semibold text-zinc-950">Scheduled Services</h4>
                  <div className="mt-2 divide-y divide-zinc-200">
                    {aircraft.serviceVisits.filter((visit) => visit.status === "SCHEDULED").map((visit) => (
                      <div key={visit.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <AircraftTitleHeader
                          aircraftImageUrl={aircraft.aircraftImageUrl}
                          tailNumber={aircraft.tailNumber}
                          make={aircraft.make}
                          model={aircraft.model}
                          subtitle={`${formatDate(visit.date)} - ${visit.serviceTypes.join(", ") || "Scheduled service"}`}
                          statusBadge={<span className="w-fit rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold">{formatStatus(visit.status)}</span>}
                          size="compact"
                        />
                        <ButtonLink href={`/api/service-visits/${visit.id}/scheduled-confirmation/pdf`} variant="secondary" className="gap-2">
                          <Download className="h-4 w-4" />
                          Confirmation PDF
                        </ButtonLink>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-5">
                  <h4 className="font-semibold text-zinc-950">Selected Photos</h4>
                  <div className="mt-2 space-y-2">
                    {aircraft.serviceVisits.filter((visit) => visit.status === "COMPLETED" || visit.status === "REPORT_SENT").flatMap((visit) =>
                      visit.photos.slice(0, 4).map((photo) => (
                        <div key={photo.id} className="rounded-md border border-zinc-200 p-3 text-sm">
                          <p className="font-medium text-zinc-950">
                            {photo.stage} - {photo.category}
                          </p>
                          <p className="mt-1 text-zinc-600">{photo.caption || photo.storagePath}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                <div className="mt-5">
                  <h4 className="font-semibold text-zinc-950">Completed Reports</h4>
                  <div className="mt-2 divide-y divide-zinc-200">
                    {aircraft.serviceVisits.filter((visit) => visit.status === "COMPLETED" || visit.status === "REPORT_SENT").map((visit) => {
                      const scoredCategories = visit.conditionScores.filter((score) => !score.notApplicable);
                      const average =
                        scoredCategories.length > 0
                          ? Math.round(scoredCategories.reduce((sum, score) => sum + score.score, 0) / scoredCategories.length)
                          : null;
                      return (
                        <div key={visit.id} className="py-3">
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
                            <ButtonLink href={`/api/reports/${visit.id}/pdf`} variant="secondary" className="gap-2">
                              <Download className="h-4 w-4" />
                              PDF
                            </ButtonLink>
                          </div>
                          <div className="mt-3 grid gap-3">
                            {visit.conditionScores.map((score) => (
                              <div key={score.id} className="rounded-md border border-zinc-200 bg-zinc-50 p-3 text-sm">
                                <div className="flex items-start justify-between gap-3">
                                  <p className="font-semibold text-zinc-950">{score.category}</p>
                                  <span className="rounded-full bg-black px-2 py-1 text-xs font-semibold text-jet-gold">{score.notApplicable ? "N/A" : `${score.score}/10`}</span>
                                </div>
                                {score.technicianNotes ? <p className="mt-2 text-zinc-700">{score.technicianNotes}</p> : null}
                                {score.recommendedAction ? <p className="mt-1 text-zinc-600">Recommended action: {score.recommendedAction}</p> : null}
                                {score.photos.length ? (
                                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                    {score.photos.slice(0, 4).map((photo) => (
                                      <a key={photo.id} href={photo.publicUrl ?? "#"} className="overflow-hidden rounded-md border border-zinc-200 bg-white" target="_blank" rel="noreferrer">
                                        {photo.publicUrl ? (
                                          <div
                                            aria-label={photo.caption || `${photo.stage} ${photo.category}`}
                                            className="h-24 bg-zinc-100 bg-cover bg-center"
                                            style={{ backgroundImage: `url("${photo.publicUrl}")` }}
                                          />
                                        ) : null}
                                        <div className="p-2 text-xs">
                                          <p className="font-semibold text-zinc-800">{photo.stage}</p>
                                          <p className="mt-1 text-zinc-600">{photo.caption || photo.storagePath}</p>
                                        </div>
                                      </a>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="mt-5">
                  <h4 className="font-semibold text-zinc-950">Open Recommendations</h4>
                  <div className="mt-2 space-y-2">
                    {aircraft.recommendations.map((rec) => (
                      <div key={rec.id} className="rounded-md border border-zinc-200 p-3 text-sm">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-medium text-zinc-950">{rec.title}</p>
                          <span className="text-xs font-semibold text-zinc-500">{rec.priority}</span>
                        </div>
                        <p className="mt-1 text-zinc-600">{rec.description}</p>
                        <p className="mt-2 text-xs text-zinc-500">Due {formatDate(rec.dueDate)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

type PortalVisit = {
  id: string;
  date: Date;
  status: string;
  serviceLocation: string;
  serviceTypes: string[];
  scheduledStartTime?: Date | null;
  scheduledEndTime?: Date | null;
  clientFacingSummary?: string | null;
  requestedChangeMessage?: string | null;
  approvedAt?: Date | null;
  aircraft: {
    tailNumber: string;
    make: string;
    model: string;
    aircraftImageUrl?: string | null;
  };
};

function PortalVisitGroup({
  title,
  visits,
  approveVisit,
  requestChange,
  allowActions = false
}: {
  title: string;
  visits: PortalVisit[];
  approveVisit?: (formData: FormData) => Promise<void>;
  requestChange?: (formData: FormData) => Promise<void>;
  allowActions?: boolean;
}) {
  return (
    <div className="mt-5">
      <h3 className="font-semibold text-zinc-950">{title}</h3>
      <div className="mt-2 space-y-3">
        {visits.length ? (
          visits.map((visit) => (
            <article key={visit.id} className="rounded-md border border-zinc-200 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <AircraftTitleHeader
                    aircraftImageUrl={visit.aircraft.aircraftImageUrl}
                    tailNumber={visit.aircraft.tailNumber}
                    make={visit.aircraft.make}
                    model={visit.aircraft.model}
                    statusBadge={<span className="w-fit rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold">{formatStatus(visit.status)}</span>}
                    size="compact"
                  />
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                    <PortalMetric label="Date" value={formatDate(visit.date)} />
                    <PortalMetric label="Start" value={formatTime(visit.scheduledStartTime)} />
                    <PortalMetric label="End" value={formatTime(visit.scheduledEndTime)} />
                    <PortalMetric label="Location" value={visit.serviceLocation} />
                    <PortalMetric label="Services" value={visit.serviceTypes.join(", ") || "Not selected"} />
                  </dl>
                  {visit.clientFacingSummary ? <p className="mt-3 text-sm text-zinc-700">{visit.clientFacingSummary}</p> : null}
                  {visit.status === "SCHEDULED" ? (
                    <p className="mt-3 rounded-md bg-green-50 p-3 text-sm text-green-800">
                      Service approved. JetGlow has confirmed your scheduled service.
                    </p>
                  ) : null}
                  {visit.requestedChangeMessage ? <p className="mt-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900">{visit.requestedChangeMessage}</p> : null}
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <ButtonLink href={`/api/service-visits/${visit.id}/scheduled-confirmation/pdf`} variant="secondary" className="gap-2">
                      <Download className="h-4 w-4" />
                      Confirmation PDF
                    </ButtonLink>
                    {allowActions && approveVisit && requestChange ? (
                      <>
                        <form action={approveVisit}>
                          <input type="hidden" name="visitId" value={visit.id} />
                          <Button className="w-full sm:w-auto">Approve</Button>
                        </form>
                        <form action={requestChange} className="flex flex-col gap-2 sm:min-w-72">
                          <input type="hidden" name="visitId" value={visit.id} />
                          <textarea name="requestedChangeMessage" className="field min-h-20" placeholder="Request a different date, time, or service note" required />
                          <Button variant="secondary" className="w-full sm:w-auto">Request Change</Button>
                        </form>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            </article>
          ))
        ) : (
          <p className="text-sm text-zinc-600">No visits in this group.</p>
        )}
      </div>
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

type ClientAircraft = {
  id: string;
  tailNumber: string;
  make: string;
  model: string;
  programType: string;
  nextRecommendedServiceDate?: Date | null;
  aircraftImageUrl?: string | null;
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

function clientUpcomingItems(aircraft: ClientAircraft) {
  const recommendationItems = aircraft.recommendations
    .filter((rec) => isDateInUpcomingFilter(rec.dueDate, "next-30"))
    .map((rec) => ({
      id: `recommendation-${rec.id}`,
      aircraft,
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
          aircraft,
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

function formatTime(value?: Date | null) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}
