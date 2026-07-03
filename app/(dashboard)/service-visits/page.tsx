import Link from "next/link";
import { ClipboardCheck, Clock, FileText, Plus } from "lucide-react";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { ButtonLink } from "@/components/Button";
import { conditionScoringSummary } from "@/components/ConditionScoreForm";
import { EmptyState } from "@/components/EmptyState";
import { SectionHeader } from "@/components/SectionHeader";
import { StatCard } from "@/components/StatCard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeServiceVisitFilter, serviceVisitFilters, serviceVisitWhere } from "@/lib/service-visit-filters";
import { formatDate, formatStatus } from "@/lib/utils";

export default async function ServiceVisitsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const user = await requireUser(["ADMIN", "TECHNICIAN"]);
  const { filter } = await searchParams;
  const activeFilter = normalizeServiceVisitFilter(filter, user.role === "ADMIN");
  const where = serviceVisitWhere(activeFilter);

  const [visits, activeCount, completedCount, reportSentCount] = await Promise.all([
    prisma.serviceVisit.findMany({
      where,
      orderBy: { date: "desc" },
      include: { aircraft: true, client: true, technician: true, photos: true, conditionScores: { where: { inspectionPhase: "POST_INSPECTION" } }, reports: true }
    }),
    prisma.serviceVisit.count({ where: { archivedAt: null, deletedAt: null, status: { in: ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "DRAFT"] } } }),
    prisma.serviceVisit.count({ where: { archivedAt: null, deletedAt: null, status: "COMPLETED" } }),
    prisma.serviceVisit.count({ where: { archivedAt: null, deletedAt: null, status: "REPORT_SENT" } })
  ]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Service Visits"
        description="Field workflow for active aircraft detailing visits, condition documentation, photos, and reports."
        actions={
          <ButtonLink href="/service-visits/new" className="gap-2">
            <Plus className="h-4 w-4" />
            Propose visit
          </ButtonLink>
        }
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Proposed / scheduled visits" value={activeCount} icon={<Clock className="h-5 w-5" />} />
        <StatCard label="Completed visits" value={completedCount} icon={<ClipboardCheck className="h-5 w-5" />} />
        <StatCard label="Reports sent" value={reportSentCount} icon={<FileText className="h-5 w-5" />} />
      </section>

      <nav className="flex flex-wrap gap-2">
        {serviceVisitFilters.filter((item) => !item.adminOnly || user.role === "ADMIN").map((item) => (
          <Link
            key={item.key}
            href={`/service-visits?filter=${item.key}`}
            className={`rounded-md border px-3 py-2 text-sm font-semibold ${
              activeFilter === item.key ? "border-black bg-black text-white" : "border-zinc-200 bg-white text-zinc-700 hover:border-jet-gold"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {visits.length === 0 ? (
        <EmptyState title="No service visits yet" description="Propose a service visit from an aircraft profile or from this list." actionHref="/service-visits/new" actionLabel="Propose visit" />
      ) : (
        <section className="grid gap-4 lg:grid-cols-2">
          {visits.map((visit) => {
            const scoringSummary = conditionScoringSummary(visit.conditionScores);
            return (
            <Link key={visit.id} href={`/service-visits/${visit.id}`} className="card block p-5 transition hover:border-jet-gold">
              <AircraftTitleHeader
                aircraftImageUrl={visit.aircraft.aircraftImageUrl}
                tailNumber={visit.aircraft.tailNumber}
                make={visit.aircraft.make}
                model={visit.aircraft.model}
                clientName={visit.client.companyName}
                statusBadge={<span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">{formatStatus(visit.status)}</span>}
                size="compact"
              />
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Metric label="Date" value={formatDate(visit.date)} />
                <Metric label="Location" value={visit.serviceLocation} />
                <Metric label="Scores" value={`${scoringSummary.completed}/${scoringSummary.total}`} />
                <Metric label="Photos" value={String(visit.photos.length)} />
              </div>
              <p className="mt-4 line-clamp-2 text-sm text-zinc-600">{visit.serviceTypes.join(", ") || "No services selected"}</p>
            </Link>
          );
          })}
        </section>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 font-medium text-zinc-900">{value}</p>
    </div>
  );
}
