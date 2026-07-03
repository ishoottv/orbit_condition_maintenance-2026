import Link from "next/link";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { SectionHeader } from "@/components/SectionHeader";
import { clientPortalClientWhere } from "@/lib/access-control";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isDateInUpcomingFilter } from "@/lib/upcoming-services";

export default async function ClientPortalPage() {
  const user = await requireUser(["ADMIN", "TECHNICIAN", "CLIENT_VIEWER"]);
  const clients = await prisma.client.findMany({
    where: clientPortalClientWhere(user),
    orderBy: { companyName: "asc" },
    include: {
      aircraft: {
        orderBy: { tailNumber: "asc" },
        include: {
          serviceVisits: {
            where: {
              archivedAt: null,
              deletedAt: null,
              status: { in: ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "CANCELED", "COMPLETED", "REPORT_SENT"] }
            },
            select: { id: true, status: true }
          },
          recommendations: {
            where: { status: "OPEN", clientVisible: true },
            select: { id: true, dueDate: true }
          }
        }
      }
    }
  });

  return (
    <div className="space-y-6">
      <SectionHeader title="Client Portal" description="Select an aircraft to view its reports, scheduled services, photos, and service updates." />

      {clients.map((client) => (
        <section key={client.id} className="space-y-4">
          {user.role !== "CLIENT_VIEWER" ? <h2 className="text-xl font-semibold text-zinc-950">{client.companyName}</h2> : null}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {client.aircraft.map((aircraft) => {
              const completedReports = aircraft.serviceVisits.filter((visit) => visit.status === "COMPLETED" || visit.status === "REPORT_SENT").length;
              const activeVisits = aircraft.serviceVisits.filter((visit) => ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED"].includes(visit.status)).length;
              const serviceUpdates = upcomingServiceCount(aircraft);

              return (
                <Link
                  key={aircraft.id}
                  href={`/client-portal/aircraft/${aircraft.id}`}
                  className="card block p-4 transition hover:border-jet-gold hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-jet-gold"
                >
                  <AircraftTitleHeader
                    aircraftImageUrl={aircraft.aircraftImageUrl}
                    tailNumber={aircraft.tailNumber}
                    make={aircraft.make}
                    model={aircraft.model}
                    programType={aircraft.programType}
                    size="standard"
                  />
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                    <AircraftCardMetric label="Reports" value={completedReports} />
                    <AircraftCardMetric label="Visits" value={activeVisits} />
                    <AircraftCardMetric label="Updates" value={serviceUpdates} />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

type ClientPortalAircraftCard = {
  nextRecommendedServiceDate?: Date | null;
  recommendations: { dueDate: Date | null }[];
};

function upcomingServiceCount(aircraft: ClientPortalAircraftCard) {
  const recommendationCount = aircraft.recommendations.filter((rec) => isDateInUpcomingFilter(rec.dueDate, "next-30")).length;
  const aircraftDateCount = isDateInUpcomingFilter(aircraft.nextRecommendedServiceDate, "next-30") ? 1 : 0;
  return recommendationCount + aircraftDateCount;
}

function AircraftCardMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md bg-zinc-50 p-2">
      <p className="font-semibold text-zinc-950">{value}</p>
      <p className="mt-1 text-zinc-500">{label}</p>
    </div>
  );
}
