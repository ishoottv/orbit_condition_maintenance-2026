import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AircraftForm } from "@/components/AircraftForm";
import { SectionHeader } from "@/components/SectionHeader";
import { aircraftImageDataFromForm } from "@/lib/aircraft-image";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { defaultClientRelationshipType } from "@/lib/recommendation-rules";

export default async function NewAircraftPage({ searchParams }: { searchParams: Promise<{ imageError?: string }> }) {
  await requireUser(["ADMIN", "TECHNICIAN"]);
  const { imageError } = await searchParams;
  const [clients, aircraftModels] = await Promise.all([
    prisma.client.findMany({ orderBy: { companyName: "asc" } }),
    prisma.aircraftModel.findMany({ orderBy: [{ aircraftType: "asc" }, { manufacturer: "asc" }, { model: "asc" }] })
  ]);

  async function createAircraft(formData: FormData) {
    "use server";
    await requireUser(["ADMIN", "TECHNICIAN"]);
    const programType = String(formData.get("programType") || "NONE");
    const aircraft = await prisma.aircraft.create({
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
        jobberClientId: optional(formData.get("jobberClientId"))
      }
    });
    try {
      const imageData = await aircraftImageDataFromForm(formData, aircraft.id);
      if (Object.keys(imageData).length) {
        await prisma.aircraft.update({ where: { id: aircraft.id }, data: imageData });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Aircraft image upload failed.";
      redirect(`/aircraft/${aircraft.id}/edit?imageError=${encodeURIComponent(message)}`);
    }
    // Phase 2: map this aircraft to Jobber equipment/custom fields here.
    revalidatePath("/aircraft");
    revalidatePath(`/aircraft/${aircraft.id}`);
    redirect(`/aircraft/${aircraft.id}`);
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Add Aircraft" description="Create an aircraft profile and assign it to a client." />
      <AircraftForm action={createAircraft} clients={clients} aircraftModels={aircraftModels} uploadError={imageError} />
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
