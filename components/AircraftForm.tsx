import type { Client } from "@prisma/client";
import { AircraftImageField } from "@/components/AircraftImageField";
import { AircraftModelSelect } from "@/components/AircraftModelSelect";
import { Button } from "@/components/Button";
import { clientRelationshipTypes, hangarStatuses, programTypes, relationshipLabels, usageProfiles } from "@/lib/constants";
import { formatStatus } from "@/lib/utils";

export function AircraftForm({
  action,
  clients,
  aircraft,
  aircraftModels,
  uploadError
}: {
  action: (formData: FormData) => Promise<void>;
  clients: Client[];
  aircraftModels: Array<{ manufacturer: string; model: string; aircraftType: string }>;
  uploadError?: string;
  aircraft?: {
    tailNumber: string;
    aircraftType?: string | null;
    manufacturer?: string | null;
    make: string;
    model: string;
    year: number | null;
    serialNumber: string | null;
    baseAirport: string | null;
    hangarLocationNotes: string | null;
    clientId: string;
    programType: string;
    clientRelationshipType?: string | null;
    usageProfile?: string | null;
    hangarStatus?: string | null;
    ceramicCoatingStatus: string | null;
    lastServiceDate: Date | null;
    nextRecommendedServiceDate: Date | null;
    recommendedServiceIntervalDays?: number | null;
    recommendedServiceType?: string | null;
    recommendationOverride?: boolean | null;
    notes: string | null;
    aircraftImageUrl: string | null;
    aircraftImagePath: string | null;
    aircraftImageUploadedAt: Date | null;
    jobberClientId: string | null;
  };
}) {
  return (
    <form action={action} className="card grid gap-4 p-5 sm:grid-cols-2">
      {uploadError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">
          {uploadError}
        </div>
      ) : null}
      <AircraftImageField currentImageUrl={aircraft?.aircraftImageUrl} tailNumber={aircraft?.tailNumber} />
      <Field name="tailNumber" label="Tail number" defaultValue={aircraft?.tailNumber} required />
      <AircraftModelSelect
        models={aircraftModels}
        defaultAircraftType={aircraft?.aircraftType}
        defaultManufacturer={aircraft?.manufacturer ?? aircraft?.make}
        defaultModel={aircraft?.model}
      />
      <Field name="year" label="Aircraft year" type="number" defaultValue={aircraft?.year?.toString() ?? ""} />
      <Field name="serialNumber" label="Serial number" defaultValue={aircraft?.serialNumber ?? ""} />
      <Field name="baseAirport" label="Base airport" defaultValue={aircraft?.baseAirport ?? ""} />
      <div>
        <label className="label" htmlFor="clientId">
          Client owner
        </label>
        <select id="clientId" name="clientId" className="field mt-1" defaultValue={aircraft?.clientId} required>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.companyName}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="programType">
          Program type
        </label>
        <select id="programType" name="programType" className="field mt-1" defaultValue={aircraft?.programType ?? "NONE"}>
          {programTypes.map((program) => (
            <option key={program} value={program}>
              {program}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="clientRelationshipType">
          Relationship status
        </label>
        <select id="clientRelationshipType" name="clientRelationshipType" className="field mt-1" defaultValue={aircraft?.clientRelationshipType ?? "ACTIVE_NON_PROGRAM"}>
          {clientRelationshipTypes.map((type) => (
            <option key={type} value={type}>
              {relationshipLabels[type]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="usageProfile">
          Usage profile
        </label>
        <select id="usageProfile" name="usageProfile" className="field mt-1" defaultValue={aircraft?.usageProfile ?? "STANDARD"}>
          {usageProfiles.map((profile) => (
            <option key={profile} value={profile}>
              {formatStatus(profile)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="hangarStatus">
          Hangar status
        </label>
        <select id="hangarStatus" name="hangarStatus" className="field mt-1" defaultValue={aircraft?.hangarStatus ?? "UNKNOWN"}>
          {hangarStatuses.map((status) => (
            <option key={status} value={status}>
              {formatStatus(status)}
            </option>
          ))}
        </select>
      </div>
      <Field name="ceramicCoatingStatus" label="Ceramic coating status" defaultValue={aircraft?.ceramicCoatingStatus ?? ""} />
      <Field name="lastServiceDate" label="Last service date" type="date" defaultValue={dateInput(aircraft?.lastServiceDate)} />
      <Field
        name="nextRecommendedServiceDate"
        label="Recommended Next Service date"
        type="date"
        defaultValue={dateInput(aircraft?.nextRecommendedServiceDate)}
      />
      <Field name="recommendedServiceIntervalDays" label="Recommended service interval days" type="number" defaultValue={aircraft?.recommendedServiceIntervalDays?.toString() ?? ""} />
      <Field name="recommendedServiceType" label="Recommended service type" defaultValue={aircraft?.recommendedServiceType ?? ""} />
      <label className="flex min-h-11 items-center gap-2 rounded-md bg-zinc-50 px-3 text-sm font-medium text-zinc-700 sm:col-span-2">
        <input name="recommendationOverride" value="true" type="checkbox" defaultChecked={Boolean(aircraft?.recommendationOverride)} className="h-5 w-5 accent-jet-gold" />
        Use manual recommended-service override until changed
      </label>
      <Field name="jobberClientId" label="Jobber client ID" defaultValue={aircraft?.jobberClientId ?? ""} />
      <Field name="hangarLocationNotes" label="Hangar/location notes" defaultValue={aircraft?.hangarLocationNotes ?? ""} wide />
      <div className="sm:col-span-2">
        <label className="label" htmlFor="notes">
          General aircraft notes
        </label>
        <textarea id="notes" name="notes" className="field mt-1 min-h-28" defaultValue={aircraft?.notes ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <Button>{aircraft ? "Save aircraft" : "Add aircraft"}</Button>
      </div>
    </form>
  );
}

function Field({
  name,
  label,
  defaultValue,
  type = "text",
  wide,
  required
}: {
  name: string;
  label: string;
  defaultValue?: string;
  type?: string;
  wide?: boolean;
  required?: boolean;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} className="field mt-1" type={type} defaultValue={defaultValue} required={required} />
    </div>
  );
}

function dateInput(value?: Date | null) {
  if (!value) return "";
  return value.toISOString().slice(0, 10);
}
