import type { Aircraft, Client } from "@prisma/client";
import { pdf } from "@react-pdf/renderer";
import { redirect } from "next/navigation";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { SectionHeader } from "@/components/SectionHeader";
import { ServiceVisitForm } from "@/components/ServiceVisitForm";
import { sendScheduledServiceEmail } from "@/lib/email";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { defaultServiceVisitType } from "@/lib/recommendation-rules";
import { ScheduledServiceConfirmationDocument } from "@/lib/scheduled-service-pdf";
import { formatDate } from "@/lib/utils";

export default async function NewServiceVisitPage({
  searchParams
}: {
  searchParams: Promise<{ aircraftId?: string; mode?: string }>;
}) {
  await requireUser(["ADMIN", "TECHNICIAN"]);
  const { aircraftId } = await searchParams;
  const [aircraft, technicians] = await Promise.all([
    prisma.aircraft.findMany({ orderBy: { tailNumber: "asc" }, include: { client: true } }),
    prisma.user.findMany({ where: { role: { in: ["ADMIN", "TECHNICIAN"] } }, orderBy: { name: "asc" } })
  ]);
  const selectedAircraft = aircraft.find((item) => item.id === aircraftId);
  const defaultStatus = "PENDING_CLIENT_APPROVAL";
  const defaultDate = dateInputValue(new Date());

  async function createVisit(formData: FormData) {
    "use server";
    await requireUser(["ADMIN", "TECHNICIAN"]);
    const aircraftRecord = await prisma.aircraft.findUniqueOrThrow({
      where: { id: String(formData.get("aircraftId")) },
      include: { client: true }
    });
    const scheduledStartTime = dateTimeFromDateAndTime(formData.get("date"), formData.get("startTime"));
    const scheduledEndTime = dateTimeFromDateAndTime(formData.get("date"), formData.get("endTime"));
    const serviceTypes = formData.getAll("serviceTypes").map(String);
    const visit = await prisma.serviceVisit.create({
      data: {
        aircraftId: aircraftRecord.id,
        clientId: aircraftRecord.clientId,
        date: dateOrToday(formData.get("date")),
        serviceLocation: String(formData.get("serviceLocation")),
        technicianId: optional(formData.get("technicianId")),
        serviceTypes,
        serviceVisitType: String(formData.get("serviceVisitType") || defaultServiceVisitType(aircraftRecord.programType, aircraftRecord.clientRelationshipType)) as never,
        serviceCategory: String(formData.get("serviceCategory") || "CUSTOM") as never,
        status: "PENDING_CLIENT_APPROVAL",
        scheduledStartTime,
        scheduledEndTime,
        scheduledConfirmationEmailStatus: "NOT_SENT",
        approvalAlertEmailStatus: "NOT_SENT",
        weatherEnvironmentNotes: optional(formData.get("weatherEnvironmentNotes")),
        technicianNotes: optional(formData.get("technicianNotes")),
        clientFacingSummary: optional(formData.get("clientFacingSummary")),
        internalNotes: optional(formData.get("internalNotes")),
        nextRecommendedServiceDate: dateOrNull(formData.get("nextRecommendedServiceDate")),
        jobberJobId: optional(formData.get("jobberJobId")),
        jobberQuoteId: optional(formData.get("jobberQuoteId")),
        jobberInvoiceId: optional(formData.get("jobberInvoiceId"))
      }
    });
    const technician = visit.technicianId ? await prisma.user.findUnique({ where: { id: visit.technicianId } }) : null;
    const calendarDescription = [
      `Aircraft: ${aircraftRecord.tailNumber} - ${aircraftRecord.make} ${aircraftRecord.model}`,
      `Client: ${aircraftRecord.client.companyName}`,
      `Services planned: ${serviceTypes.join(", ") || "Not selected"}`,
      `Service location: ${visit.serviceLocation}`,
      `Technician/team: ${technician?.name || "Unassigned"}`,
      visit.internalNotes ? `Internal notes: ${visit.internalNotes}` : null
    ].filter(Boolean).join("\n");
    await prisma.calendarEvent.create({
      data: {
        serviceVisitId: visit.id,
        aircraftId: aircraftRecord.id,
        clientId: aircraftRecord.clientId,
        title: `JetGlow Service Visit - ${aircraftRecord.tailNumber}`,
        startTime: scheduledStartTime ?? visit.date,
        endTime: scheduledEndTime,
        location: visit.serviceLocation,
        description: calendarDescription,
        status: "PENDING_CLIENT_APPROVAL",
        approvalStatus: "PENDING_CLIENT_APPROVAL",
        clientApprovalRequired: true
      }
    });
    await prisma.report.upsert({
      where: { id: `scheduled-confirmation-${visit.id}` },
      update: { title: "JetGlow Proposed Service Confirmation" },
      create: {
        id: `scheduled-confirmation-${visit.id}`,
        serviceVisitId: visit.id,
        title: "JetGlow Proposed Service Confirmation"
      }
    });
    if (formData.get("sendConfirmation") === "true") {
      const confirmationVisit = {
        ...visit,
        scheduledStartTime,
        scheduledEndTime,
        aircraft: aircraftRecord,
        client: aircraftRecord.client,
        technician
      };
      const blob = await pdf(ScheduledServiceConfirmationDocument({ visit: confirmationVisit })).toBlob();
      const result = await sendScheduledServiceEmail({
        to: optional(formData.get("clientEmail")) ?? aircraftRecord.client.email,
        subject: `JetGlow Service Approval Needed - ${aircraftRecord.tailNumber}`,
        pdf: Buffer.from(await blob.arrayBuffer())
      });
      await prisma.serviceVisit.update({
        where: { id: visit.id },
        data: {
          approvalAlertEmailStatus: result.status as never,
          approvalAlertSentAt: result.status === "SENT" ? new Date() : null,
          approvalAlertError: result.status === "SENT" ? null : result.message
        }
      });
    }
    // Phase 2: create or link Jobber job/quote/invoice records after the proposed visit shell is created.
    redirect(`/service-visits/${visit.id}`);
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Propose Service Visit"
        description="Send a proposed service date to the client for approval before the visit can be started."
      />
      {selectedAircraft ? <AircraftContextCard aircraft={selectedAircraft} /> : null}
      <ServiceVisitForm
        action={createVisit}
        aircraft={aircraft}
        technicians={technicians}
        selectedAircraftId={selectedAircraft?.id}
        defaultStatus={defaultStatus}
        defaultDate={defaultDate}
        defaultClientEmail={selectedAircraft?.client.email}
        defaultServiceVisitType={defaultServiceVisitType(selectedAircraft?.programType, selectedAircraft?.clientRelationshipType)}
      />
    </div>
  );
}

type AircraftWithClient = Aircraft & { client: Client };

function AircraftContextCard({ aircraft }: { aircraft: AircraftWithClient }) {
  return (
    <section className="card p-4">
      <AircraftTitleHeader
        aircraftImageUrl={aircraft.aircraftImageUrl}
        tailNumber={aircraft.tailNumber}
        make={aircraft.make}
        model={aircraft.model}
        clientName={aircraft.client.companyName}
        subtitle="Aircraft selected"
        programType={aircraft.programType}
        size="standard"
      />
      <div className="mt-4">
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <ContextItem label="Last service" value={formatDate(aircraft.lastServiceDate)} />
          <ContextItem label="Next service" value={formatDate(aircraft.nextRecommendedServiceDate)} />
        </dl>
      </div>
    </section>
  );
}

function ContextItem({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="mt-1 font-medium text-zinc-900">{value || "Not set"}</dd>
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
function dateOrToday(value: FormDataEntryValue | null) {
  return dateOrNull(value) ?? new Date();
}

function dateTimeFromDateAndTime(dateValue: FormDataEntryValue | null, timeValue: FormDataEntryValue | null) {
  const date = String(dateValue ?? "");
  const time = String(timeValue ?? "");
  if (!date || !time) return null;
  return new Date(`${date}T${time}:00`);
}

function dateInputValue(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
