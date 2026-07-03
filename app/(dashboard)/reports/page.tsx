import { Download } from "lucide-react";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { SectionHeader } from "@/components/SectionHeader";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatStatus } from "@/lib/utils";

export default async function ReportsPage() {
  await requireUser(["ADMIN", "TECHNICIAN"]);

  const visits = await prisma.serviceVisit.findMany({
    where: { archivedAt: null, deletedAt: null, status: { in: ["COMPLETED", "REPORT_SENT"] } },
    orderBy: { date: "desc" },
    include: { aircraft: true, client: true, reports: true, conditionScores: { where: { inspectionPhase: "POST_INSPECTION" } }, recommendations: true }
  });

  return (
    <div className="space-y-6">
      <SectionHeader title="Reports" description="Completed service visits with branded JetGlow condition reports ready to download or send." />
      {visits.length === 0 ? (
        <EmptyState title="No completed reports yet" description="Complete a service visit before generating a client condition report." />
      ) : (
        <section className="grid gap-4 lg:grid-cols-2">
          {visits.map((visit) => {
            const scoredCategories = visit.conditionScores.filter((score) => !score.notApplicable);
            const average =
              scoredCategories.length > 0
                ? Math.round(scoredCategories.reduce((total, score) => total + score.score, 0) / scoredCategories.length)
                : null;
            return (
              <article key={visit.id} className="card p-5">
                <AircraftTitleHeader
                  aircraftImageUrl={visit.aircraft.aircraftImageUrl}
                  tailNumber={visit.aircraft.tailNumber}
                  make={visit.aircraft.make}
                  model={visit.aircraft.model}
                  clientName={visit.client.companyName}
                  subtitle="Condition Report"
                  statusBadge={<span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold">{formatStatus(visit.status)}</span>}
                  size="compact"
                />
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <Metric label="Service date" value={formatDate(visit.date)} />
                  <Metric label="Location" value={visit.serviceLocation} />
                  <Metric label="Average score" value={average ? `${average}/10` : "Not scored"} />
                  <Metric label="Report records" value={String(visit.reports.length)} />
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <ButtonLink href={`/service-visits/${visit.id}`} variant="secondary">
                    View visit
                  </ButtonLink>
                  <ButtonLink href={`/api/reports/${visit.id}/pdf?phase=pre`} variant="secondary" className="gap-2">
                    <Download className="h-4 w-4" />
                    Pre PDF
                  </ButtonLink>
                  <ButtonLink href={`/api/reports/${visit.id}/pdf?phase=post`} className="gap-2">
                    <Download className="h-4 w-4" />
                    Post PDF
                  </ButtonLink>
                  <ButtonLink href={`/api/reports/${visit.id}/pdf?phase=combined`} className="gap-2">
                    <Download className="h-4 w-4" />
                    Final PDF
                  </ButtonLink>
                </div>
              </article>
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
