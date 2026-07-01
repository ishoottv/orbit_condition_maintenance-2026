import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { AlertTriangle, CheckCircle2, Download, FileText, Plus } from "lucide-react";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { Button, ButtonLink } from "@/components/Button";
import { ConditionScoreForm, conditionScoringSummary } from "@/components/ConditionScoreForm";
import { PhotoUploadForm } from "@/components/PhotoUploadForm";
import { conditionCategories, recommendationPriorities, serviceTypes } from "@/lib/constants";
import { conditionScoreClientVisible } from "@/lib/condition-score-policy";
import { canArchiveServiceVisit, canCancelServiceVisit, canDeleteServiceVisit, canStartServiceVisit } from "@/lib/access-control";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDays, recommendedServiceIntervalDays, recommendedServiceType, suggestedFollowUpIntervalDays } from "@/lib/recommendation-rules";
import { requireNonEmptyReason, validateDeleteConfirmation } from "@/lib/service-visit-management";
import { formatDate, formatStatus } from "@/lib/utils";

export default async function ServiceVisitDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ scoreStep?: string }>;
}) {
  const user = await requireUser(["ADMIN", "TECHNICIAN"]);
  const { id } = await params;
  const { scoreStep } = await searchParams;
  const visit = await prisma.serviceVisit.findUnique({
    where: { id },
    include: {
      aircraft: true,
      client: true,
      technician: true,
      conditionScores: { orderBy: { category: "asc" }, include: { photos: { orderBy: { createdAt: "desc" } } } },
      photos: { orderBy: { createdAt: "desc" } },
      recommendations: { orderBy: { createdAt: "desc" } },
      reports: true,
      calendarEvent: true
    }
  });
  if (!visit) notFound();
  const isAwaitingApproval = visit.status === "PENDING_CLIENT_APPROVAL";
  const hasChangeRequest = visit.status === "CHANGE_REQUESTED";
  const isScheduled = visit.status === "SCHEDULED";
  const isComplete = visit.status === "COMPLETED" || visit.status === "REPORT_SENT";
  const isCanceled = visit.status === "CANCELED";
  const isArchived = Boolean(visit.archivedAt);
  const isDeleted = Boolean(visit.deletedAt);
  const isManagementLocked = isCanceled || isArchived || isDeleted;
  const isPlanningLocked = isAwaitingApproval || hasChangeRequest || isScheduled || visit.status === "DRAFT" || isManagementLocked;
  const scoringSummary = conditionScoringSummary(visit.conditionScores);
  const currentScoreStep = parseScoreStep(scoreStep);
  const isScoringWizardOpen = !isPlanningLocked && typeof scoreStep === "string";
  const currentConditionPhotoStep = conditionPhotoStep(currentScoreStep);
  const clientVisiblePhotos = visit.photos.filter((photo) => photo.clientVisible);
  const generalPhotos = visit.photos.filter((photo) => !photo.conditionScoreId);
  const clientVisibleRecommendations = visit.recommendations.filter((rec) => rec.clientVisible);
  const reportWarnings = [
    scoringSummary.completed < conditionCategories.length
      ? `Missing condition scores (${scoringSummary.completed}/${conditionCategories.length} completed)`
      : null,
    visit.clientFacingSummary ? null : "Missing client-facing summary",
    clientVisiblePhotos.length > 0 ? null : "No client-visible photos",
    visit.recommendations.length > 0 ? null : "No recommendations added",
    visit.recommendations.length > 0 && clientVisibleRecommendations.length === 0 ? "No client-visible recommendations" : null
  ].filter(Boolean) as string[];
  const suggestedInterval = suggestedFollowUpIntervalDays(visit.serviceCategory);
  const calculatedInterval =
    visit.aircraft.recommendationOverride && visit.aircraft.recommendedServiceIntervalDays
      ? visit.aircraft.recommendedServiceIntervalDays
      : recommendedServiceIntervalDays({
          aircraftType: visit.aircraft.aircraftType,
          usageProfile: visit.aircraft.usageProfile,
          hangarStatus: visit.aircraft.hangarStatus,
          programType: visit.aircraft.programType,
          clientRelationshipType: visit.aircraft.clientRelationshipType,
          serviceCategory: visit.serviceCategory,
          ceramicCoatingStatus: visit.aircraft.ceramicCoatingStatus
        });
  const recommendedDate =
    visit.nextRecommendedServiceDate ??
    (visit.aircraft.recommendationOverride ? visit.aircraft.nextRecommendedServiceDate : null) ??
    (calculatedInterval ? addDays(visit.date, calculatedInterval) : null);
  const calculatedServiceType =
    visit.aircraft.recommendedServiceType ||
    recommendedServiceType({
      programType: visit.aircraft.programType,
      clientRelationshipType: visit.aircraft.clientRelationshipType,
      serviceCategory: visit.serviceCategory
    });

  async function saveScores(formData: FormData) {
    "use server";
    await requireUser(["ADMIN", "TECHNICIAN"]);
    const { id: visitId } = await params;
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({ where: { id: visitId } });
    ensureVisitCanBeEdited(currentVisit);

    const category = String(formData.get("scoreCategory") ?? "");
    if (!conditionCategories.includes(category as (typeof conditionCategories)[number])) throw new Error("Unknown condition scoring category.");
    const key = category.replaceAll(" ", "_").replaceAll("/", "_").toLowerCase();
    const existing = await prisma.conditionScore.findUnique({ where: { serviceVisitId_category: { serviceVisitId: visitId, category } } });
    const microStep = String(formData.get("microStep") ?? "");
    const actionChoice = optional(formData.get(`${key}:actionChoice`));
    const customAction = optional(formData.get(`${key}:customAction`));
    const nextAction = actionChoice === "Custom recommendation" ? customAction : actionChoice;
    const existingScore = existing?.score ?? 8;
    const existingNotApplicable = Boolean(existing?.notApplicable);
    const nextNotApplicable = formData.has(`${key}:notApplicable`) ? formData.get(`${key}:notApplicable`) === "true" : existingNotApplicable;
    const nextScore = formData.has(`${key}:score`) || formData.has(`${key}:scoreNumber`)
      ? clampScore(Number(formData.get(`${key}:scoreNumber`) || formData.get(`${key}:score`)))
      : existingScore;
    const updateData = {
      score: nextNotApplicable ? existingScore : nextScore,
      notApplicable: nextNotApplicable,
      technicianNotes: microStep === "notes" ? optional(formData.get(`${key}:notes`)) : existing?.technicianNotes ?? null,
      recommendedAction: microStep === "action" ? nextAction : existing?.recommendedAction ?? null,
      clientVisible: conditionScoreClientVisible()
    };
    await prisma.conditionScore.upsert({
      where: { serviceVisitId_category: { serviceVisitId: visitId, category } },
      update: updateData,
      create: {
        serviceVisitId: visitId,
        aircraftId: currentVisit.aircraftId,
        category,
        ...updateData,
        clientVisible: conditionScoreClientVisible()
      }
    });
    revalidatePath(`/service-visits/${visitId}`);
    const targetStep = normalizeScoreStep(formData.get("targetStep"), String(formData.get("currentStep") ?? "0.0"));
    redirect(`/service-visits/${visitId}?scoreStep=${targetStep}`);
  }

  async function startService() {
    "use server";
    await requireUser(["ADMIN", "TECHNICIAN"]);
    const { id: visitId } = await params;
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({
      where: { id: visitId },
      include: { conditionScores: true }
    });
    ensureVisitCanBeEdited(currentVisit);
    if (currentVisit.status === "IN_PROGRESS") {
      revalidatePath(`/service-visits/${visitId}`);
      redirect(`/service-visits/${visitId}`);
    }
    if (currentVisit.status !== "SCHEDULED") {
      throw new Error(
        currentVisit.status === "PENDING_CLIENT_APPROVAL"
          ? "This service visit cannot be started until the client approves the proposed service/date."
          : currentVisit.status === "CHANGE_REQUESTED"
            ? "This service visit has a client change request and must be resubmitted or approved before starting."
            : "This service visit is not ready to start."
      );
    }
    await prisma.serviceVisit.update({
      where: { id: visitId },
      data: { status: "IN_PROGRESS", actualStartedAt: new Date() }
    });
    await prisma.calendarEvent.update({
      where: { serviceVisitId: visitId },
      data: { status: "IN_PROGRESS" }
    }).catch(() => undefined);
    revalidatePath(`/service-visits/${visitId}`);
    redirect(`/service-visits/${visitId}`);
  }

  async function resubmitForApproval(formData: FormData) {
    "use server";
    await requireUser(["ADMIN", "TECHNICIAN"]);
    const { id: visitId } = await params;
    const date = dateOrNull(formData.get("date")) ?? new Date();
    const scheduledStartTime = dateTimeFromDateAndTime(formData.get("date"), formData.get("startTime"));
    const scheduledEndTime = dateTimeFromDateAndTime(formData.get("date"), formData.get("endTime"));
    const serviceTypesSelected = formData.getAll("serviceTypes").map(String);
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({
      where: { id: visitId },
      include: { aircraft: true, client: true, technician: true }
    });
    if (currentVisit.archivedAt || currentVisit.deletedAt || currentVisit.status === "CANCELED") {
      throw new Error("This service visit cannot be resubmitted because it is canceled, archived, or deleted.");
    }
    const updatedVisit = await prisma.serviceVisit.update({
      where: { id: visitId },
      data: {
        date,
        scheduledStartTime,
        scheduledEndTime,
        serviceLocation: String(formData.get("serviceLocation")),
        serviceTypes: serviceTypesSelected,
        clientFacingSummary: optional(formData.get("clientFacingSummary")),
        internalNotes: optional(formData.get("internalNotes")),
        status: "PENDING_CLIENT_APPROVAL",
        requestedChangeByUserId: null,
        requestedChangeAt: null,
        requestedChangeMessage: null,
        resubmittedForApprovalAt: new Date()
      }
    });
    await prisma.calendarEvent.update({
      where: { serviceVisitId: visitId },
      data: {
        startTime: scheduledStartTime ?? updatedVisit.date,
        endTime: scheduledEndTime,
        location: updatedVisit.serviceLocation,
        description: [
          `Aircraft: ${currentVisit.aircraft.tailNumber} - ${currentVisit.aircraft.make} ${currentVisit.aircraft.model}`,
          `Client: ${currentVisit.client.companyName}`,
          `Services planned: ${serviceTypesSelected.join(", ") || "Not selected"}`,
          `Service location: ${updatedVisit.serviceLocation}`,
          `Technician/team: ${currentVisit.technician?.name || "Unassigned"}`,
          updatedVisit.internalNotes ? `Internal notes: ${updatedVisit.internalNotes}` : null
        ].filter(Boolean).join("\n"),
        status: "PENDING_CLIENT_APPROVAL",
        approvalStatus: "PENDING_CLIENT_APPROVAL",
        confirmedAt: null,
        clientApprovedAt: null,
        clientApprovalRequired: true
      }
    }).catch(() => undefined);
    revalidatePath(`/service-visits/${visitId}`);
  }

  async function adminOverrideStart(formData: FormData) {
    "use server";
    await requireUser(["ADMIN"]);
    const { id: visitId } = await params;
    const reason = String(formData.get("adminOverrideReason") ?? "").trim();
    if (!reason) throw new Error("Admin override reason is required.");
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({
      where: { id: visitId },
      include: { conditionScores: true }
    });
    if (currentVisit.archivedAt || currentVisit.deletedAt) throw new Error("This service visit cannot be started.");
    await prisma.serviceVisit.update({
      where: { id: visitId },
      data: {
        status: "IN_PROGRESS",
        actualStartedAt: new Date(),
        adminOverrideStartedAt: new Date(),
        adminOverrideReason: reason
      }
    });
    await prisma.calendarEvent.update({
      where: { serviceVisitId: visitId },
      data: { status: "IN_PROGRESS" }
    }).catch(() => undefined);
    revalidatePath(`/service-visits/${visitId}`);
  }

  async function saveVisitNotes(formData: FormData) {
    "use server";
    await requireUser(["ADMIN", "TECHNICIAN"]);
    const { id: visitId } = await params;
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({ where: { id: visitId } });
    ensureVisitCanBeEdited(currentVisit);
    await prisma.serviceVisit.update({
      where: { id: visitId },
      data: {
        technicianNotes: optional(formData.get("technicianNotes")),
        clientFacingSummary: optional(formData.get("clientFacingSummary")),
        internalNotes: optional(formData.get("internalNotes")),
        weatherEnvironmentNotes: optional(formData.get("weatherEnvironmentNotes")),
        nextRecommendedServiceDate: dateOrNull(formData.get("nextRecommendedServiceDate"))
      }
    });
    revalidatePath(`/service-visits/${visitId}`);
  }

  async function completeVisit(formData: FormData) {
    "use server";
    await requireUser(["ADMIN", "TECHNICIAN"]);
    const { id: visitId } = await params;
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({ where: { id: visitId }, include: { aircraft: true } });
    ensureVisitCanBeEdited(currentVisit);
    const serviceDate = currentVisit.date;
    const manualDate = dateOrNull(formData.get("recommendedServiceDate"));
    const interval =
      numberOrNull(formData.get("recommendedServiceIntervalDays")) ??
      recommendedServiceIntervalDays({
        aircraftType: currentVisit.aircraft.aircraftType,
        usageProfile: currentVisit.aircraft.usageProfile,
        hangarStatus: currentVisit.aircraft.hangarStatus,
        programType: currentVisit.aircraft.programType,
        clientRelationshipType: currentVisit.aircraft.clientRelationshipType,
        serviceCategory: currentVisit.serviceCategory,
        ceramicCoatingStatus: currentVisit.aircraft.ceramicCoatingStatus
      });
    const nextDate = manualDate ?? (currentVisit.aircraft.recommendationOverride ? currentVisit.aircraft.nextRecommendedServiceDate : null) ?? (interval ? addDays(serviceDate, interval) : null);
    const nextType =
      optional(formData.get("recommendedServiceType")) ??
      recommendedServiceType({
        programType: currentVisit.aircraft.programType,
        clientRelationshipType: currentVisit.aircraft.clientRelationshipType,
        serviceCategory: currentVisit.serviceCategory
      });
    await prisma.serviceVisit.update({
      where: { id: visitId },
      data: { status: "COMPLETED", nextRecommendedServiceDate: nextDate }
    });
    await prisma.aircraft.update({
      where: { id: currentVisit.aircraftId },
      data: {
        lastServiceDate: serviceDate,
        nextRecommendedServiceDate: nextDate,
        recommendedServiceIntervalDays: interval,
        recommendedServiceType: nextType
      }
    });
    if (formData.get("recommendFollowUp") === "true") {
      await prisma.recommendation.create({
        data: {
          aircraftId: currentVisit.aircraftId,
          serviceVisitId: currentVisit.id,
          title: nextType,
          description:
            optional(formData.get("clientFacingSummary")) ??
            (nextDate
              ? `Based on the aircraft condition and the service performed, JetGlow recommends the next appearance maintenance visit by ${formatDate(nextDate)}.`
              : "Based on the aircraft condition and the service performed, JetGlow recommends a future appearance maintenance visit."),
          internalNotes: optional(formData.get("internalNotes")),
          priority: String(formData.get("priority") || "MEDIUM") as never,
          recommendedServiceType: nextType,
          dueDate: nextDate,
          clientVisible: formData.getAll("clientVisible").includes("true"),
          status: "OPEN"
        }
      });
    }
    // Phase 2: notify Jobber that field work is complete and reconcile invoice/report status here.
    await prisma.report.upsert({
      where: { id: `report-${visitId}` },
      update: {},
      create: {
        id: `report-${visitId}`,
        serviceVisitId: visitId,
        title: "JetGlow Aircraft Condition Maintenance Report"
      }
    });
    revalidatePath(`/service-visits/${visitId}`);
    revalidatePath("/reports");
    revalidatePath("/dashboard");
    revalidatePath("/recommendations");
  }

  async function createRecommendation(formData: FormData) {
    "use server";
    await requireUser(["ADMIN", "TECHNICIAN"]);
    const { id: visitId } = await params;
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({ where: { id: visitId } });
    ensureVisitCanBeEdited(currentVisit);
    await prisma.recommendation.create({
      data: {
        aircraftId: currentVisit.aircraftId,
        serviceVisitId: currentVisit.id,
        title: String(formData.get("title")),
        description: String(formData.get("description")),
        priority: String(formData.get("priority")) as never,
        recommendedServiceType: optional(formData.get("recommendedServiceType")),
        dueDate: dateOrNull(formData.get("dueDate")),
        clientVisible: formData.get("clientVisible") === "true",
        status: "OPEN"
      }
    });
    revalidatePath(`/service-visits/${visitId}`);
  }

  async function cancelVisit(formData: FormData) {
    "use server";
    const actor = await requireUser(["ADMIN", "TECHNICIAN"]);
    const { id: visitId } = await params;
    const reason = requireNonEmptyReason(formData.get("cancellationReason"), "Cancellation reason");
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({ where: { id: visitId } });
    if (!canCancelServiceVisit(actor, currentVisit)) throw new Error("This service visit cannot be canceled.");
    await prisma.serviceVisit.update({
      where: { id: visitId },
      data: {
        status: "CANCELED",
        canceledAt: new Date(),
        canceledByUserId: actor.id,
        cancellationReason: reason
      }
    });
    await prisma.calendarEvent.update({
      where: { serviceVisitId: visitId },
      data: { status: "CANCELED", approvalStatus: "CANCELED", clientApprovalRequired: false }
    }).catch(() => undefined);
    revalidatePath(`/service-visits/${visitId}`);
    revalidatePath("/service-visits");
    revalidatePath("/calendar");
    revalidatePath("/client-portal");
  }

  async function archiveVisit() {
    "use server";
    const actor = await requireUser(["ADMIN", "TECHNICIAN"]);
    const { id: visitId } = await params;
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({ where: { id: visitId } });
    if (!canArchiveServiceVisit(actor, currentVisit)) throw new Error("This service visit cannot be archived.");
    await prisma.serviceVisit.update({
      where: { id: visitId },
      data: {
        archivedAt: new Date(),
        archivedByUserId: actor.id
      }
    });
    await prisma.calendarEvent.update({
      where: { serviceVisitId: visitId },
      data: { status: currentVisit.status === "CANCELED" ? "CANCELED" : "ARCHIVED" }
    }).catch(() => undefined);
    revalidatePath(`/service-visits/${visitId}`);
    revalidatePath("/service-visits");
    revalidatePath("/calendar");
    revalidatePath("/client-portal");
  }

  async function deleteVisit(formData: FormData) {
    "use server";
    const actor = await requireUser(["ADMIN"]);
    const { id: visitId } = await params;
    const reason = validateDeleteConfirmation(formData.get("deleteConfirmation"), formData.get("deletionReason"));
    const currentVisit = await prisma.serviceVisit.findUniqueOrThrow({ where: { id: visitId } });
    if (!canDeleteServiceVisit(actor, currentVisit)) throw new Error("This service visit cannot be deleted.");
    await prisma.serviceVisit.update({
      where: { id: visitId },
      data: {
        deletedAt: new Date(),
        deletedByUserId: actor.id,
        deletionReason: reason
      }
    });
    await prisma.calendarEvent.update({
      where: { serviceVisitId: visitId },
      data: { status: "DELETED", approvalStatus: "DELETED", clientApprovalRequired: false }
    }).catch(() => undefined);
    revalidatePath(`/service-visits/${visitId}`);
    revalidatePath("/service-visits");
    revalidatePath("/calendar");
    revalidatePath("/client-portal");
  }

  return (
    <div className="space-y-6">
      <AircraftTitleHeader
        aircraftImageUrl={visit.aircraft.aircraftImageUrl}
        tailNumber={visit.aircraft.tailNumber}
        make={visit.aircraft.make}
        model={visit.aircraft.model}
        clientName={visit.client.companyName}
        subtitle={`${formatDate(visit.date)} - Service Visit`}
        statusBadge={<span className="w-fit rounded-full bg-zinc-100 px-3 py-1 text-sm font-semibold text-zinc-700">{formatStatus(visit.status)}</span>}
        size="large"
        actions={<ButtonLink href="/service-visits" variant="secondary">All visits</ButtonLink>}
      />

      <section className="card p-4 md:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-zinc-500">Field Actions</p>
            <h2 className="text-lg font-semibold text-zinc-950">{formatStatus(visit.status)}</h2>
          </div>
          <p className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-semibold text-zinc-700">{scoringSummary.completed}/{scoringSummary.total} scores</p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {canStartServiceVisit(user, visit) ? (
            <form action={startService}>
              <Button className="min-h-14 w-full text-base">Start Service</Button>
            </form>
          ) : null}
          {!isPlanningLocked ? (
            <>
              <ButtonLink href={`/service-visits/${visit.id}?scoreStep=${currentScoreStep}#condition-scoring`} className="min-h-14 w-full text-base">
                {scoringSummary.status === "Not Started" ? "Start Scoring" : "Continue Scoring"}
              </ButtonLink>
              <ButtonLink href={isScoringWizardOpen ? `/service-visits/${visit.id}?scoreStep=${currentConditionPhotoStep}#condition-scoring` : "#service-photos"} variant="secondary" className="min-h-14 w-full text-base">
                {isScoringWizardOpen ? "Upload Score Photos" : "Upload Photos"}
              </ButtonLink>
              {!isComplete ? (
                <ButtonLink href="#complete-service" variant="secondary" className="min-h-14 w-full text-base">
                  Complete Visit
                </ButtonLink>
              ) : (
                <ButtonLink href={`/api/reports/${visit.id}/pdf`} variant="secondary" className="min-h-14 w-full text-base">
                  View Report
                </ButtonLink>
              )}
            </>
          ) : null}
          {isAwaitingApproval || hasChangeRequest ? (
            <ButtonLink href={`/api/service-visits/${visit.id}/scheduled-confirmation/pdf`} variant="secondary" className="min-h-14 w-full text-base">
              View Proposal
            </ButtonLink>
          ) : null}
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-zinc-200 bg-black p-5 text-white">
          <AircraftTitleHeader
            aircraftImageUrl={visit.aircraft.aircraftImageUrl}
            tailNumber={visit.aircraft.tailNumber}
            make={visit.aircraft.make}
            model={visit.aircraft.model}
            clientName={visit.client.companyName}
            size="standard"
            statusBadge={<span className="w-fit rounded-full bg-white px-3 py-1 text-sm font-semibold text-black">{formatStatus(visit.status)}</span>}
            className="[&_h1]:text-white [&_p]:text-zinc-300"
          />
        </div>
        <div className="grid gap-4 p-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Service date" value={formatDate(visit.date)} />
          <Metric label="Scheduled start" value={formatTime(visit.scheduledStartTime)} />
          <Metric label="Estimated end" value={formatTime(visit.scheduledEndTime)} />
          <Metric label="Location" value={visit.serviceLocation} />
          <Metric label="Visit type" value={formatStatus(visit.serviceVisitType)} />
          <Metric label="Service category" value={formatStatus(visit.serviceCategory)} />
          <Metric label="Technician" value={visit.technician?.name || "Unassigned"} />
          <Metric label="Recommended Next Service" value={formatDate(visit.nextRecommendedServiceDate)} />
          <Metric label="Canceled" value={formatDate(visit.canceledAt)} />
          <Metric label="Archived" value={formatDate(visit.archivedAt)} />
          <Metric label="Deleted" value={formatDate(visit.deletedAt)} />
        </div>
        {isCanceled || isArchived || isDeleted ? (
          <div className="border-t border-zinc-200 bg-zinc-50 p-5 text-sm text-zinc-700">
            {isCanceled ? <p><strong className="text-zinc-950">Canceled:</strong> {visit.cancellationReason || "No reason recorded."}</p> : null}
            {isArchived ? <p><strong className="text-zinc-950">Archived:</strong> This visit is hidden from default operational lists.</p> : null}
            {isDeleted ? <p><strong className="text-zinc-950">Deleted:</strong> {visit.deletionReason || "No reason recorded."}</p> : null}
          </div>
        ) : null}
        <div className="border-t border-zinc-200 p-5">
          <p className="label">Services performed</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {visit.serviceTypes.map((service) => (
              <span key={service} className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-medium text-zinc-800">
                {service}
              </span>
            ))}
          </div>
        </div>
      </section>

      {isScheduled ? (
        <section className="card p-5">
          <h2 className="text-lg font-semibold text-zinc-950">Scheduled Service Confirmation</h2>
          <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Calendar event" value={visit.calendarEvent?.title || "Not created"} />
            <Metric label="Approval alert" value={formatStatus(visit.approvalAlertEmailStatus ?? "NOT_SENT")} />
            <Metric label="Approval status" value={formatStatus(visit.status)} />
            <Metric label="Start time" value={formatTime(visit.scheduledStartTime)} />
            <Metric label="End time" value={formatTime(visit.scheduledEndTime)} />
          </div>
          {visit.approvedAt ? <p className="mt-4 rounded-md bg-green-50 p-3 text-sm text-green-800">Approved at {formatDate(visit.approvedAt)} {formatTime(visit.approvedAt)}.</p> : null}
          {visit.calendarEvent ? <p className="mt-4 whitespace-pre-line rounded-md bg-zinc-50 p-3 text-sm text-zinc-700">{visit.calendarEvent.description}</p> : null}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={`/api/service-visits/${visit.id}/scheduled-confirmation/pdf`} variant="secondary" className="min-h-12 gap-2">
              <Download className="h-4 w-4" />
              Scheduled-service PDF
            </ButtonLink>
            {canStartServiceVisit(user, visit) ? (
              <form action={startService}>
                <Button className="min-h-12 w-full sm:w-auto">Start Service</Button>
              </form>
            ) : null}
          </div>
          <p className="mt-4 text-sm text-zinc-600">
            The technician documentation workspace unlocks after service is started.
          </p>
        </section>
      ) : null}

      {isAwaitingApproval || hasChangeRequest ? (
        <section className="card p-5">
          <h2 className="text-lg font-semibold text-zinc-950">{isAwaitingApproval ? "Pending Client Approval" : "Change Requested"}</h2>
          <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Calendar event" value={visit.calendarEvent?.title || "Not created"} />
            <Metric label="Approval alert" value={formatStatus(visit.approvalAlertEmailStatus ?? "NOT_SENT")} />
            <Metric label="Requested change at" value={formatDate(visit.requestedChangeAt)} />
            <Metric label="Approved at" value={formatDate(visit.approvedAt)} />
            <Metric label="Approved by" value={visit.approvedByUserId || "Not approved"} />
            <Metric label="Change requested by" value={visit.requestedChangeByUserId || "Not set"} />
          </div>
          {hasChangeRequest ? (
            <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {visit.requestedChangeMessage || "The client requested a change but did not leave a message."}
            </p>
          ) : (
            <p className="mt-4 rounded-md bg-zinc-50 p-3 text-sm text-zinc-700">
              This service visit cannot be started until the client approves the proposed service/date.
            </p>
          )}
          {visit.approvalAlertError ? <p className="mt-3 rounded-md bg-zinc-50 p-3 text-sm text-zinc-700">{visit.approvalAlertError}</p> : null}
          <div className="mt-5">
            <ButtonLink href={`/api/service-visits/${visit.id}/scheduled-confirmation/pdf`} variant="secondary" className="min-h-12 gap-2">
              <Download className="h-4 w-4" />
              Proposed-service PDF
            </ButtonLink>
          </div>
          {hasChangeRequest ? (
            <form action={resubmitForApproval} className="mt-5 grid gap-4 rounded-md border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-2">
              <h3 className="text-base font-semibold text-zinc-950 sm:col-span-2">Revise and Resubmit for Client Approval</h3>
              <input name="date" type="date" className="field" defaultValue={dateInputValue(visit.date)} required />
              <input name="startTime" type="time" className="field" defaultValue={timeInputValue(visit.scheduledStartTime)} required />
              <input name="endTime" type="time" className="field" defaultValue={timeInputValue(visit.scheduledEndTime)} />
              <input name="serviceLocation" className="field" defaultValue={visit.serviceLocation} required />
              <textarea name="clientFacingSummary" className="field min-h-20 sm:col-span-2" defaultValue={visit.clientFacingSummary ?? ""} placeholder="Client-facing notes" />
              <textarea name="internalNotes" className="field min-h-20 sm:col-span-2" defaultValue={visit.internalNotes ?? ""} placeholder="Internal notes" />
              <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2 lg:grid-cols-3">
                {serviceTypes.map((service) => (
                  <label key={service} className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm">
                    <input name="serviceTypes" value={service} type="checkbox" defaultChecked={visit.serviceTypes.includes(service)} className="h-4 w-4 accent-jet-gold" />
                    {service}
                  </label>
                ))}
              </div>
              <Button className="sm:col-span-2 sm:w-fit">Resubmit for Client Approval</Button>
            </form>
          ) : null}
          {user.role === "ADMIN" ? (
            <form action={adminOverrideStart} className="mt-5 rounded-md border border-amber-200 bg-amber-50 p-4">
              <h3 className="font-semibold text-amber-950">Admin Override Start</h3>
              <p className="mt-1 text-sm text-amber-900">Use only when service must start before client portal approval is recorded.</p>
              <textarea name="adminOverrideReason" className="field mt-3 min-h-20 bg-white" placeholder="Required override reason" required />
              <Button className="mt-3">Start With Admin Override</Button>
            </form>
          ) : null}
        </section>
      ) : null}

      {isPlanningLocked ? null : (
        <>
      {isScoringWizardOpen ? null : <ReportReadiness warnings={reportWarnings} />}

      <section id="condition-scoring" className="scroll-mt-24 space-y-4">
        <div className="card p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-zinc-500">Condition Scoring</p>
              <h2 className="mt-1 text-xl font-semibold text-zinc-950">
                Condition Scoring: {scoringSummary.completed} of {scoringSummary.total} categories completed
              </h2>
              <p className="mt-1 text-sm font-semibold text-zinc-700">{scoringSummary.status}</p>
              <p className="mt-2 text-sm text-zinc-600">
                Work through one condition category at a time. Scores, notes, and category photos are client-facing.
              </p>
            </div>
            <ButtonLink href={`/service-visits/${visit.id}?scoreStep=${currentScoreStep}`} className="min-h-12 w-full sm:w-auto">
              {scoringSummary.status === "Not Started" ? "Start Condition Scoring" : "Continue Condition Scoring"}
            </ButtonLink>
          </div>
        </div>
        <ConditionScoreForm action={saveScores} scores={visit.conditionScores} serviceVisitId={visit.id} aircraftId={visit.aircraftId} currentStep={currentScoreStep} />
      </section>

      {isScoringWizardOpen ? null : (
        <>
      <section id="service-photos" className="card scroll-mt-24 p-5">
        <h2 className="text-lg font-semibold">Photos</h2>
        <div className="mt-4">
          <PhotoUploadForm serviceVisitId={visit.id} aircraftId={visit.aircraftId} />
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {generalPhotos.map((photo) => (
            <div key={photo.id} className="overflow-hidden rounded-md border border-zinc-200 bg-white text-sm">
              {photo.publicUrl ? (
                <div
                  aria-label={photo.caption || `${photo.stage} ${photo.category}`}
                  className="h-36 bg-zinc-100 bg-cover bg-center"
                  style={{ backgroundImage: `url("${photo.publicUrl}")` }}
                />
              ) : null}
              <div className="p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{photo.stage} - {photo.category}</p>
                  <span className="text-xs text-zinc-500">{photo.clientVisible ? "Client" : "Internal"}</span>
                </div>
                <p className="mt-1 text-zinc-600">{photo.caption || photo.storagePath}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-semibold">Recommendations</h2>
        <form action={createRecommendation} className="mt-4 grid gap-3 rounded-md border border-zinc-200 bg-zinc-50 p-4 md:grid-cols-2">
          <input name="title" className="field" placeholder="Recommendation title" required />
          <select name="priority" className="field" defaultValue="MEDIUM">
            {recommendationPriorities.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          <textarea name="description" className="field min-h-24 md:col-span-2" placeholder="Description" required />
          <select name="recommendedServiceType" className="field" defaultValue="">
            <option value="">Recommended service type</option>
            {serviceTypes.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </select>
          <input name="dueDate" type="date" className="field" />
          <label className="flex min-h-11 items-center gap-2 rounded-md bg-white px-3 text-sm font-medium text-zinc-700">
            <input name="clientVisible" value="true" type="checkbox" defaultChecked className="h-5 w-5 accent-jet-gold" />
            Client-visible
          </label>
          <p className="rounded-md bg-white px-3 py-2 text-xs text-zinc-500 md:col-span-2">
            Leave Client-visible unchecked for internal-only recommendations.
          </p>
          <Button className="gap-2 md:w-fit">
            <Plus className="h-4 w-4" />
            Add recommendation
          </Button>
        </form>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {visit.recommendations.map((rec) => (
            <div key={rec.id} className="rounded-md border border-zinc-200 p-4">
              <p className="font-medium text-zinc-950">{rec.title}</p>
              <p className="mt-2 text-sm text-zinc-600">{rec.description}</p>
              <p className="mt-3 text-xs font-medium text-zinc-500">
                {rec.priority} - {rec.status} - {rec.clientVisible ? "Client-visible" : "Internal"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <form action={saveVisitNotes} className="card p-5">
          <h2 className="text-lg font-semibold text-zinc-950">Technician Notes and Client-Facing Summary</h2>
          <div className="mt-4 grid gap-4">
            <TextArea name="weatherEnvironmentNotes" label="Weather/environment notes" defaultValue={visit.weatherEnvironmentNotes} />
            <TextArea name="technicianNotes" label="Technician notes" defaultValue={visit.technicianNotes} />
            <TextArea name="clientFacingSummary" label="Client-facing summary" defaultValue={visit.clientFacingSummary} />
            <TextArea name="internalNotes" label="Internal notes" defaultValue={visit.internalNotes} />
            <div>
              <label className="label" htmlFor="nextRecommendedServiceDate">
                Next recommended service date
              </label>
              <input
                id="nextRecommendedServiceDate"
                name="nextRecommendedServiceDate"
                className="field mt-1"
                type="date"
                defaultValue={visit.nextRecommendedServiceDate?.toISOString().slice(0, 10) ?? ""}
              />
            </div>
          </div>
          <Button className="mt-4 min-h-12 w-full sm:w-auto">Save visit notes</Button>
        </form>

        <div id="complete-service" className="card scroll-mt-24 p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <FileText className="h-5 w-5 text-jet-gold" />
            Complete Service and Generate Final Report
          </h2>
          <p className="mt-2 text-sm text-zinc-600">
            Complete the service after scores, photos, notes, and recommendations are ready. Warnings above do not block final PDF generation.
          </p>
          <div className="mt-5 flex flex-col gap-3">
            {!isComplete ? (
              <form action={completeVisit} className="space-y-3 rounded-md border border-zinc-200 bg-zinc-50 p-4">
                <h3 className="font-semibold text-zinc-950">Recommended Next Service</h3>
                <p className="text-sm text-zinc-600">
                  Based on the aircraft condition and the service performed, JetGlow recommends the next appearance maintenance visit by {formatDate(recommendedDate)}.
                </p>
                <div className="grid gap-3">
                  <label className="flex min-h-11 items-center gap-2 rounded-md bg-white px-3 text-sm font-medium text-zinc-700">
                    <input name="recommendFollowUp" value="true" type="checkbox" defaultChecked className="h-5 w-5 accent-jet-gold" />
                    Create follow-up recommendation
                  </label>
                  <div>
                    <label className="label" htmlFor="recommendedServiceType">
                      Recommended service type
                    </label>
                    <input id="recommendedServiceType" name="recommendedServiceType" className="field mt-1 bg-white" defaultValue={calculatedServiceType} />
                  </div>
                  <div>
                    <label className="label" htmlFor="recommendedServiceIntervalDays">
                      Recommended interval days
                    </label>
                    <input
                      id="recommendedServiceIntervalDays"
                      name="recommendedServiceIntervalDays"
                      type="number"
                      className="field mt-1 bg-white"
                      defaultValue={calculatedInterval?.toString() ?? ""}
                      placeholder={suggestedInterval ? `${suggestedInterval} days suggested by category` : "Manual"}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="recommendedServiceDate">
                      Follow-up date
                    </label>
                    <input id="recommendedServiceDate" name="recommendedServiceDate" type="date" className="field mt-1 bg-white" defaultValue={dateInput(recommendedDate)} />
                  </div>
                  <select name="priority" className="field bg-white" defaultValue="MEDIUM">
                    {recommendationPriorities.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                  <textarea
                    name="clientFacingSummary"
                    className="field min-h-24 bg-white"
                    defaultValue={
                      recommendedDate
                        ? `Based on the aircraft condition and the service performed, JetGlow recommends the next appearance maintenance visit by ${formatDate(recommendedDate)}.`
                        : ""
                    }
                  />
                  <textarea name="internalNotes" className="field min-h-20 bg-white" placeholder="Internal follow-up notes" />
                  <label className="flex min-h-11 items-center gap-2 rounded-md bg-white px-3 text-sm font-medium text-zinc-700">
                    <input name="clientVisible" value="false" type="hidden" />
                    <input name="clientVisible" value="true" type="checkbox" defaultChecked className="h-5 w-5 accent-jet-gold" />
                    Client-visible recommendation
                  </label>
                </div>
                <Button className="min-h-12 w-full gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Complete Service
                </Button>
              </form>
            ) : null}
            <ButtonLink href={`/api/reports/${visit.id}/pdf`} variant={isComplete ? "primary" : "secondary"} className="min-h-12 w-full gap-2">
              <Download className="h-4 w-4" />
              Generate Final Condition Report
            </ButtonLink>
          </div>
          <dl className="mt-5 space-y-3 text-sm">
            <Row label="Jobber job ID" value={visit.jobberJobId} />
            <Row label="Jobber quote ID" value={visit.jobberQuoteId} />
            <Row label="Jobber invoice ID" value={visit.jobberInvoiceId} />
          </dl>
        </div>
      </section>
        </>
      )}
        </>
      )}
      {isScoringWizardOpen ? null : (
        <ServiceVisitManagement
          userRole={user.role}
          visit={visit}
          cancelVisit={cancelVisit}
          archiveVisit={archiveVisit}
          deleteVisit={deleteVisit}
        />
      )}
    </div>
  );
}

function ServiceVisitManagement({
  userRole,
  visit,
  cancelVisit,
  archiveVisit,
  deleteVisit
}: {
  userRole: string;
  visit: { status: string; archivedAt?: Date | null; deletedAt?: Date | null };
  cancelVisit: (formData: FormData) => Promise<void>;
  archiveVisit: (formData: FormData) => Promise<void>;
  deleteVisit: (formData: FormData) => Promise<void>;
}) {
  const user = { role: userRole };
  const canCancel = canCancelServiceVisit(user, visit);
  const canArchive = canArchiveServiceVisit(user, visit);
  const canDelete = canDeleteServiceVisit(user, visit);
  if (!canCancel && !canArchive && !canDelete) return null;

  return (
    <section className="card border-red-200 bg-red-50 p-5">
      <h2 className="text-lg font-semibold text-red-950">Service Visit Management</h2>
      <p className="mt-1 text-sm text-red-900">
        Use cancel for real services that will not happen, archive to reduce clutter, and delete only for mistakes, duplicates, or test records.
      </p>
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {canCancel ? (
          <form action={cancelVisit} className="rounded-md border border-red-200 bg-white p-4">
            <h3 className="font-semibold text-zinc-950">Cancel Visit</h3>
            <p className="mt-1 text-sm text-zinc-600">Keeps all photos, reports, approvals, and notes while marking the visit canceled.</p>
            <textarea name="cancellationReason" className="field mt-3 min-h-24" placeholder="Required cancellation reason" required />
            <Button variant="secondary" className="mt-3 min-h-12 w-full">Cancel Visit</Button>
          </form>
        ) : null}
        {canArchive ? (
          <form action={archiveVisit} className="rounded-md border border-zinc-200 bg-white p-4">
            <h3 className="font-semibold text-zinc-950">Archive Visit</h3>
            <p className="mt-1 text-sm text-zinc-600">Preserves history and hides the visit from default operational lists and calendar views.</p>
            <Button variant="secondary" className="mt-3 min-h-12 w-full">Archive Visit</Button>
          </form>
        ) : null}
        {canDelete ? (
          <form action={deleteVisit} className="rounded-md border border-red-300 bg-white p-4">
            <h3 className="font-semibold text-red-950">Delete Visit</h3>
            <p className="mt-1 text-sm text-red-900">
              Delete this service visit permanently? This should only be used for mistakes, duplicates, or test records. Cancel or archive real service history instead.
            </p>
            <input name="deleteConfirmation" className="field mt-3" placeholder="Type DELETE" pattern="DELETE" required />
            <textarea name="deletionReason" className="field mt-3 min-h-24" placeholder="Required deletion reason" required />
            <Button className="mt-3 min-h-12 w-full bg-red-700 text-white hover:bg-red-800">Delete Visit</Button>
          </form>
        ) : null}
      </div>
    </section>
  );
}

function ReportReadiness({ warnings }: { warnings: string[] }) {
  const ready = warnings.length === 0;
  return (
    <section className="card p-5">
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${ready ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
          {ready ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
        </div>
        <div>
          <h2 className="text-lg font-semibold text-zinc-950">Report Readiness</h2>
          {ready ? (
            <p className="mt-1 text-sm text-green-700">Ready to generate report.</p>
          ) : (
            <div className="mt-2 space-y-1 text-sm text-zinc-700">
              {warnings.map((warning) => (
                <p key={warning}>- {warning}</p>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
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
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="label">{label}</p>
      <p className="mt-1 font-medium text-zinc-900">{value}</p>
    </div>
  );
}
function formatTime(value?: Date | null) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}
function TextArea({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string | null }) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <textarea id={name} name={name} className="field mt-1 min-h-24" defaultValue={defaultValue ?? ""} />
    </div>
  );
}
function optional(value: FormDataEntryValue | null) {
  const stringValue = String(value ?? "").trim();
  return stringValue.length ? stringValue : null;
}
function dateOrNull(value: FormDataEntryValue | null) {
  const stringValue = String(value ?? "");
  return stringValue ? new Date(`${stringValue}T00:00:00`) : null;
}
function numberOrNull(value: FormDataEntryValue | null) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
function dateInput(value?: Date | null) {
  if (!value) return "";
  return value.toISOString().slice(0, 10);
}
function dateTimeFromDateAndTime(dateValue: FormDataEntryValue | null, timeValue: FormDataEntryValue | null) {
  const date = String(dateValue ?? "");
  const time = String(timeValue ?? "");
  if (!date || !time) return null;
  return new Date(`${date}T${time}:00`);
}
function dateInputValue(value?: Date | null) {
  if (!value) return "";
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function timeInputValue(value?: Date | null) {
  if (!value) return "";
  const date = new Date(value);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
function clampScore(value: number) {
  if (!Number.isFinite(value)) return 1;
  return Math.min(10, Math.max(1, Math.round(value)));
}
function parseScoreStep(value?: string) {
  return normalizeScoreStep(value ?? "0.0", "0.0");
}
function conditionPhotoStep(value: string) {
  const category = clampStepNumber(String(value).split(".")[0] ?? "0", conditionCategories.length - 1);
  return `${category}.3`;
}
function normalizeScoreStep(value: FormDataEntryValue | null, fallback: string) {
  const raw = String(value ?? fallback);
  if (raw.includes(".")) {
    const [categoryValue, microValue] = raw.split(".");
    const category = clampStepNumber(categoryValue, conditionCategories.length);
    const micro = clampStepNumber(microValue, 5);
    return `${category}.${micro}`;
  }
  const category = clampStepNumber(raw, conditionCategories.length);
  return category >= conditionCategories.length ? String(conditionCategories.length) : `${category}.0`;
}
function clampStepNumber(value: string, max: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(max, Math.max(0, Math.round(parsed)));
}
function ensureVisitCanBeEdited(visit: { status: string; archivedAt?: Date | null; deletedAt?: Date | null }) {
  if (visit.archivedAt || visit.deletedAt || visit.status === "CANCELED") {
    throw new Error("This service visit is canceled, archived, or deleted and cannot be edited.");
  }
}
