import type { Aircraft, Client, User } from "@prisma/client";
import { Button } from "@/components/Button";
import { serviceCategories, serviceCategoryLabels, serviceTypes, serviceVisitTypeLabels, serviceVisitTypes } from "@/lib/constants";
import { defaultServiceVisitType } from "@/lib/recommendation-rules";
import { formatStatus } from "@/lib/utils";

type AircraftWithClient = Aircraft & { client: Client };

export function ServiceVisitForm({
  action,
  aircraft,
  technicians,
  selectedAircraftId,
  defaultStatus = "PENDING_CLIENT_APPROVAL",
  defaultDate,
  defaultStartTime = "09:00",
  defaultEndTime = "17:00",
  defaultClientEmail,
  defaultServiceVisitType = "INDIVIDUAL_SERVICE"
}: {
  action: (formData: FormData) => Promise<void>;
  aircraft: AircraftWithClient[];
  technicians: User[];
  selectedAircraftId?: string;
  defaultStatus?: string;
  defaultDate?: string;
  defaultStartTime?: string;
  defaultEndTime?: string;
  defaultClientEmail?: string;
  defaultServiceVisitType?: string;
}) {
  return (
    <form action={action} className="card grid gap-4 p-5 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="aircraftId">
          Aircraft
        </label>
        <select id="aircraftId" name="aircraftId" className="field mt-1" required defaultValue={selectedAircraftId ?? aircraft[0]?.id}>
          {aircraft.map((item) => (
            <option key={item.id} value={item.id}>
              {item.tailNumber} - {item.make} {item.model} ({item.client.companyName})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="technicianId">
          Technician
        </label>
        <select id="technicianId" name="technicianId" className="field mt-1">
          <option value="">Unassigned</option>
          {technicians.map((technician) => (
            <option key={technician.id} value={technician.id}>
              {technician.name}
            </option>
          ))}
        </select>
      </div>
      <Field name="date" label="Service date" type="date" required defaultValue={defaultDate} />
      <Field name="startTime" label="Start time" type="time" required defaultValue={defaultStartTime} />
      <Field name="endTime" label="Estimated end time" type="time" defaultValue={defaultEndTime} />
      <Field name="serviceLocation" label="Service location" required />
      <div>
        <label className="label" htmlFor="serviceVisitType">
          Visit type
        </label>
        <select id="serviceVisitType" name="serviceVisitType" className="field mt-1" defaultValue={defaultServiceVisitType}>
          {serviceVisitTypes.map((type) => (
            <option key={type} value={type}>
              {serviceVisitTypeLabels[type]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="serviceCategory">
          Service category
        </label>
        <select id="serviceCategory" name="serviceCategory" className="field mt-1" defaultValue="CUSTOM">
          {serviceCategories.map((category) => (
            <option key={category} value={category}>
              {serviceCategoryLabels[category]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <p className="label">Visit status</p>
        <input name="status" type="hidden" value={defaultStatus} />
        <p className="mt-1 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-semibold text-zinc-900">
          {formatStatus(defaultStatus)}
        </p>
      </div>
      <Field name="nextRecommendedServiceDate" label="Next recommended service date" type="date" />
      <Field name="clientEmail" label="Client email" type="email" defaultValue={defaultClientEmail} />
      <div className="sm:col-span-2">
        <span className="label">Services planned</span>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {serviceTypes.map((type) => (
            <label key={type} className="flex items-center gap-2 rounded-md border border-zinc-200 px-3 py-2 text-sm">
              <input name="serviceTypes" value={type} type="checkbox" className="h-4 w-4 accent-jet-gold" />
              {type}
            </label>
          ))}
        </div>
      </div>
      <TextArea name="clientFacingSummary" label="Client-facing scheduled-service notes" />
      <TextArea name="technicianNotes" label="Technician notes" />
      <TextArea name="internalNotes" label="Internal notes" />
      <Field name="jobberJobId" label="Jobber job ID" />
      <Field name="jobberQuoteId" label="Jobber quote ID" />
      <Field name="jobberInvoiceId" label="Jobber invoice ID" />
      <label className="flex min-h-11 items-center gap-2 rounded-md bg-zinc-50 px-3 text-sm font-medium text-zinc-700 sm:col-span-2">
        <input name="sendConfirmation" value="true" type="checkbox" className="h-5 w-5 accent-jet-gold" />
        Send scheduled-service confirmation PDF now
      </label>
      <div className="sm:col-span-2">
        <Button>Create proposed service</Button>
      </div>
    </form>
  );
}

export function visitTypeForAircraft(aircraft?: Aircraft | null) {
  return defaultServiceVisitType(aircraft?.programType, aircraft?.clientRelationshipType);
}

function Field({
  name,
  label,
  type = "text",
  required,
  defaultValue
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} className="field mt-1" type={type} required={required} defaultValue={defaultValue} />
    </div>
  );
}

function TextArea({ name, label }: { name: string; label: string }) {
  return (
    <div className="sm:col-span-2">
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <textarea id={name} name={name} className="field mt-1 min-h-24" />
    </div>
  );
}
