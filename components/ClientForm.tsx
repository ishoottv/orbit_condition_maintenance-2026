import { Button } from "@/components/Button";

export function ClientForm({
  action,
  client
}: {
  action: (formData: FormData) => Promise<void>;
  client?: {
    companyName: string;
    contactName: string;
    email: string;
    phone: string | null;
    billingAddress: string | null;
    notes: string | null;
    jobberClientId: string | null;
  };
}) {
  return (
    <form action={action} className="card grid gap-4 p-5 sm:grid-cols-2">
      <Field name="companyName" label="Company name" defaultValue={client?.companyName} required />
      <Field name="contactName" label="Contact name" defaultValue={client?.contactName} required />
      <Field name="email" label="Email" type="email" defaultValue={client?.email} required />
      <Field name="phone" label="Phone" defaultValue={client?.phone ?? ""} />
      <Field name="billingAddress" label="Billing address" defaultValue={client?.billingAddress ?? ""} wide />
      <Field name="jobberClientId" label="Jobber client ID" defaultValue={client?.jobberClientId ?? ""} />
      <div className="sm:col-span-2">
        <label className="label" htmlFor="notes">
          Notes
        </label>
        <textarea id="notes" name="notes" className="field mt-1 min-h-28" defaultValue={client?.notes ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <Button>{client ? "Save client" : "Add client"}</Button>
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
