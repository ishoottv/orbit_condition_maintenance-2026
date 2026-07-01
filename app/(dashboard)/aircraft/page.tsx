import Link from "next/link";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { SectionHeader } from "@/components/SectionHeader";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";

export default async function AircraftPage() {
  await requireUser(["ADMIN", "TECHNICIAN"]);
  const aircraft = await prisma.aircraft.findMany({
    orderBy: { tailNumber: "asc" },
    include: { client: true, serviceVisits: true, recommendations: { where: { status: "OPEN" } } }
  });

  return (
    <div className="space-y-6">
      <SectionHeader title="Aircraft" description="Aircraft profiles, condition timelines, service programs, and upcoming maintenance recommendations." actions={<ButtonLink href="/aircraft/new">Add aircraft</ButtonLink>} />
      {aircraft.length === 0 ? (
        <EmptyState title="No aircraft yet" description="Create an aircraft profile and assign it to a client." actionHref="/aircraft/new" actionLabel="Add aircraft" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {aircraft.map((item) => (
            <Link key={item.id} href={`/aircraft/${item.id}`} className="card p-5 transition hover:border-jet-gold">
              <AircraftTitleHeader
                aircraftImageUrl={item.aircraftImageUrl}
                tailNumber={item.tailNumber}
                make={item.make}
                model={item.model}
                clientName={item.client.companyName}
                programType={item.programType}
                size="compact"
              />
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-zinc-500">Last service</p>
                  <p className="font-medium">{formatDate(item.lastServiceDate)}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Next service</p>
                  <p className="font-medium">{formatDate(item.nextRecommendedServiceDate)}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Visits</p>
                  <p className="font-medium">{item.serviceVisits.length}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Open recs</p>
                  <p className="font-medium">{item.recommendations.length}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
