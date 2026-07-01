import Link from "next/link";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { SectionHeader } from "@/components/SectionHeader";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatStatus } from "@/lib/utils";

const filters = [
  { key: "active", label: "Active" },
  { key: "scheduled", label: "Scheduled" },
  { key: "pending", label: "Pending Approval" },
  { key: "change-requested", label: "Change Requested" },
  { key: "canceled", label: "Canceled" },
  { key: "archived", label: "Archived" },
  { key: "deleted", label: "Deleted" }
];

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const user = await requireUser(["ADMIN", "TECHNICIAN"]);
  const { filter = "active" } = await searchParams;
  const activeFilter = filter === "deleted" && user.role !== "ADMIN" ? "active" : filter;
  const allEvents = await prisma.calendarEvent.findMany({
    orderBy: { startTime: "asc" },
    include: { serviceVisit: { include: { aircraft: true, client: true, technician: true } } }
  });
  const events = allEvents.filter((event) => calendarVisitMatches(event.serviceVisit, activeFilter));

  return (
    <div className="space-y-6">
      <SectionHeader title="Internal Calendar" description="Scheduled JetGlow service visits stored inside Orbit. External calendar sync is planned for a later phase." />
      <nav className="flex flex-wrap gap-2">
        {filters.filter((item) => item.key !== "deleted" || user.role === "ADMIN").map((item) => (
          <Link
            key={item.key}
            href={`/calendar?filter=${item.key}`}
            className={`rounded-md border px-3 py-2 text-sm font-semibold ${
              activeFilter === item.key ? "border-black bg-black text-white" : "border-zinc-200 bg-white text-zinc-700 hover:border-jet-gold"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <section className="grid gap-4 lg:grid-cols-2">
        {events.map((event) => (
          <Link key={event.id} href={`/service-visits/${event.serviceVisitId}`} className="card block p-5 transition hover:border-jet-gold">
            <AircraftTitleHeader
              aircraftImageUrl={event.serviceVisit.aircraft.aircraftImageUrl}
              tailNumber={event.serviceVisit.aircraft.tailNumber}
              make={event.serviceVisit.aircraft.make}
              model={event.serviceVisit.aircraft.model}
              clientName={event.serviceVisit.client.companyName}
              subtitle={event.title}
              statusBadge={<span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold">{formatStatus(event.status)}</span>}
              size="compact"
            />
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <Metric label="Date" value={formatDate(event.startTime)} />
              <Metric label="Time" value={`${formatTime(event.startTime)} - ${formatTime(event.endTime)}`} />
              <Metric label="Location" value={event.location} />
            </div>
            <p className="mt-4 whitespace-pre-line text-sm text-zinc-600">{event.description}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}

function calendarVisitMatches(visit: { status: string; archivedAt?: Date | null; deletedAt?: Date | null }, filter: string) {
  if (filter === "scheduled") return !visit.archivedAt && !visit.deletedAt && visit.status === "SCHEDULED";
  if (filter === "pending") return !visit.archivedAt && !visit.deletedAt && visit.status === "PENDING_CLIENT_APPROVAL";
  if (filter === "change-requested") return !visit.archivedAt && !visit.deletedAt && visit.status === "CHANGE_REQUESTED";
  if (filter === "canceled") return !visit.archivedAt && !visit.deletedAt && visit.status === "CANCELED";
  if (filter === "archived") return Boolean(visit.archivedAt) && !visit.deletedAt;
  if (filter === "deleted") return Boolean(visit.deletedAt);
  return !visit.archivedAt && !visit.deletedAt && visit.status !== "CANCELED";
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
