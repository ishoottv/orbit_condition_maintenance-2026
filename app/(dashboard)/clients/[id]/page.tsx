import { notFound } from "next/navigation";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { ButtonLink } from "@/components/Button";
import { SectionHeader } from "@/components/SectionHeader";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatStatus } from "@/lib/utils";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["ADMIN", "TECHNICIAN"]);
  const { id } = await params;
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      aircraft: { orderBy: { tailNumber: "asc" } },
      serviceVisits: { orderBy: { date: "desc" }, include: { aircraft: true, technician: true } }
    }
  });
  if (!client) notFound();

  return (
    <div className="space-y-6">
      <SectionHeader
        title={client.companyName}
        description={`${client.contactName} - ${client.email}`}
        actions={<ButtonLink href={`/clients/${client.id}/edit`} variant="secondary">Edit client</ButtonLink>}
      />
      <section className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="card p-5">
          <h2 className="text-lg font-semibold">Client Details</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Phone" value={client.phone} />
            <Row label="Billing address" value={client.billingAddress} />
            <Row label="Jobber client ID" value={client.jobberClientId} />
            <Row label="Notes" value={client.notes} />
          </dl>
        </div>
        <div className="card p-5">
          <h2 className="text-lg font-semibold">Assigned Aircraft</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {client.aircraft.map((aircraft) => (
              <a key={aircraft.id} href={`/aircraft/${aircraft.id}`} className="rounded-md border border-zinc-200 p-4 hover:border-jet-gold">
                <AircraftTitleHeader
                  aircraftImageUrl={aircraft.aircraftImageUrl}
                  tailNumber={aircraft.tailNumber}
                  make={aircraft.make}
                  model={aircraft.model}
                  programType={aircraft.programType}
                  size="compact"
                />
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="card p-5">
        <h2 className="text-lg font-semibold">Service History</h2>
        <div className="mt-4 divide-y divide-zinc-200">
          {client.serviceVisits.map((visit) => (
            <a key={visit.id} href={`/service-visits/${visit.id}`} className="block py-3">
              <AircraftTitleHeader
                aircraftImageUrl={visit.aircraft.aircraftImageUrl}
                tailNumber={visit.aircraft.tailNumber}
                make={visit.aircraft.make}
                model={visit.aircraft.model}
                subtitle={visit.serviceTypes.join(", ") || "Service visit"}
                statusBadge={<span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">{formatStatus(visit.status)}</span>}
                size="compact"
              />
              <p className="mt-2 text-sm text-zinc-500">{formatDate(visit.date)}</p>
            </a>
          ))}
        </div>
      </section>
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
