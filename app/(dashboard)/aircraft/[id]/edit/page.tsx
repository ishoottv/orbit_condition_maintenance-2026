import { notFound, redirect } from "next/navigation";
import { AircraftForm } from "@/components/AircraftForm";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { aircraftImageDataFromForm } from "@/lib/aircraft-image";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { defaultClientRelationshipType } from "@/lib/recommendation-rules";

export default async function EditAircraftPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ imageError?: string }>;
}) {
  await requireUser(["ADMIN", "TECHNICIAN"]);
  const { id } = await params;
  const { imageError } = await searchParams;
  const [aircraft, clients, aircraftModels] = await Promise.all([
    prisma.aircraft.findUnique({ where: { id } }),
    prisma.client.findMany({ orderBy: { companyName: "asc" } }),
    prisma.aircraftModel.findMany({ orderBy: [{ aircraftType: "asc" }, { manufacturer: "asc" }, { model: "asc" }] })
  ]);
  if (!aircraft) notFound();

  async function updateAircraft(formData: FormData) {
    "use server";
    await requireUser(["ADMIN", "TECHNICIAN"]);
    let imageData = {};
    try {
      imageData = await aircraftImageDataFromForm(formData, id);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Aircraft image upload failed.";
      redirect(`/aircraft/${id}/edit?imageError=${encodeURIComponent(message)}`);
    }
    const programType = String(formData.get("programType") || "NONE");
    await prisma.aircraft.update({
      where: { id },
      data: {
        tailNumber: String(formData.get("tailNumber")),
        aircraftType: requiredText(formData.get("aircraftType"), "Aircraft type"),
        manufacturer: requiredText(formData.get("manufacturer"), "Manufacturer"),
        make: requiredText(formData.get("make"), "Manufacturer"),
        model: requiredText(formData.get("model"), "Model"),
        year: numberOrNull(formData.get("year")),
        serialNumber: optional(formData.get("serialNumber")),
        baseAirport: optional(formData.get("baseAirport")),
        hangarLocationNotes: optional(formData.get("hangarLocationNotes")),
        clientId: String(formData.get("clientId")),
        programType: programType as never,
        clientRelationshipType: defaultClientRelationshipType(programType, String(formData.get("clientRelationshipType") || "ACTIVE_NON_PROGRAM")) as never,
        usageProfile: String(formData.get("usageProfile") || "STANDARD") as never,
        hangarStatus: String(formData.get("hangarStatus") || "UNKNOWN") as never,
        ceramicCoatingStatus: optional(formData.get("ceramicCoatingStatus")),
        lastServiceDate: dateOrNull(formData.get("lastServiceDate")),
        nextRecommendedServiceDate: dateOrNull(formData.get("nextRecommendedServiceDate")),
        recommendedServiceIntervalDays: numberOrNull(formData.get("recommendedServiceIntervalDays")),
        recommendedServiceType: optional(formData.get("recommendedServiceType")),
        recommendationOverride: formData.get("recommendationOverride") === "true",
        notes: optional(formData.get("notes")),
        jobberClientId: optional(formData.get("jobberClientId")),
        ...imageData
      }
    });
    // Phase 2: map this aircraft to Jobber equipment/custom fields here.
    redirect(`/aircraft/${id}`);
  }

  return (
    <div className="space-y-6">
      <AircraftTitleHeader
        aircraftImageUrl={aircraft.aircraftImageUrl}
        tailNumber={aircraft.tailNumber}
        make={aircraft.make}
        model={aircraft.model}
        subtitle="Edit aircraft profile"
        programType={aircraft.programType}
        size="standard"
      />
      <AircraftForm action={updateAircraft} clients={clients} aircraft={aircraft} aircraftModels={aircraftModels} uploadError={imageError} />
    </div>
  );
}

function optional(value: FormDataEntryValue | null) {
  const stringValue = String(value ?? "").trim();
  return stringValue.length ? stringValue : null;
}
function requiredText(value: FormDataEntryValue | null, label: string) {
  const stringValue = String(value ?? "").trim();
  if (!stringValue) throw new Error(`${label} is required`);
  return stringValue;
}
function numberOrNull(value: FormDataEntryValue | null) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
function dateOrNull(value: FormDataEntryValue | null) {
  const stringValue = String(value ?? "");
  return stringValue ? new Date(`${stringValue}T00:00:00`) : null;
}
