import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, ArrowRight, Building2, CalendarClock, CalendarDays, ClipboardCheck, FileText, Plane, Plus, Wrench } from "lucide-react";
import { AircraftTitleHeader } from "@/components/AircraftTitleHeader";
import { ButtonLink } from "@/components/Button";
import { SectionHeader } from "@/components/SectionHeader";
import { StatCard } from "@/components/StatCard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isDateInUpcomingFilter } from "@/lib/upcoming-services";
import { formatDate, formatStatus } from "@/lib/utils";

export default async function DashboardPage() {
  await requireUser(["ADMIN", "TECHNICIAN"]);

  const [
    totalAircraft,
    activeVisits,
    pendingApprovalVisits,
    changeRequestedVisits,
    scheduledVisits,
    inProgressVisits,
    completedReports,
    openRecommendations,
    upcomingServices,
    scheduledVisitRows,
    pendingApprovalRows,
    inProgressRows,
    highPriorityRecommendations
  ] = await Promise.all([
    prisma.aircraft.count(),
    prisma.serviceVisit.count({
      where: { archivedAt: null, deletedAt: null, status: { in: ["PENDING_CLIENT_APPROVAL", "CHANGE_REQUESTED", "SCHEDULED", "DRAFT", "IN_PROGRESS"] } }
    }),
    prisma.serviceVisit.count({ where: { archivedAt: null, deletedAt: null, status: "PENDING_CLIENT_APPROVAL" } }),
    prisma.serviceVisit.count({ where: { archivedAt: null, deletedAt: null, status: "CHANGE_REQUESTED" } }),
    prisma.serviceVisit.count({ where: { archivedAt: null, deletedAt: null, status: "SCHEDULED" } }),
    prisma.serviceVisit.count({ where: { archivedAt: null, deletedAt: null, status: "IN_PROGRESS" } }),
    prisma.serviceVisit.count({ where: { archivedAt: null, deletedAt: null, status: { in: ["COMPLETED", "REPORT_SENT"] } } }),
    prisma.recommendation.count({ where: { status: "OPEN" } }),
    prisma.aircraft.findMany({
      where: {
        OR: [{ nextRecommendedServiceDate: { not: null } }, { recommendations: { some: { status: "OPEN" } } }]
      },
      orderBy: { nextRecommendedServiceDate: "asc" },
      include: { client: true, recommendations: { where: { status: "OPEN" } } }
    }),
    prisma.serviceVisit.findMany({
      where: { archivedAt: null, deletedAt: null, status: "SCHEDULED" },
      orderBy: [{ scheduledStartTime: "asc" }, { date: "asc" }],
      take: 4,
      include: { aircraft: true, client: true, technician: true }
    }),
    prisma.serviceVisit.findMany({
      where: { archivedAt: null, deletedAt: null, status: "PENDING_CLIENT_APPROVAL" },
      orderBy: [{ scheduledStartTime: "asc" }, { date: "asc" }],
      take: 4,
      include: { aircraft: true, client: true, technician: true }
    }),
    prisma.serviceVisit.findMany({
      where: { archivedAt: null, deletedAt: null, status: "IN_PROGRESS" },
      orderBy: [{ actualStartedAt: "desc" }, { date: "desc" }],
      take: 4,
      include: { aircraft: true, client: true, technician: true }
    }),
    prisma.recommendation.findMany({
      where: { status: "OPEN", priority: { in: ["HIGH", "URGENT"] } },
      orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
      take: 5,
      include: { aircraft: { include: { client: true } } }
    })
  ]);

  const upcomingServiceItems = upcomingServices
    .filter(
      (aircraft) =>
        isDateInUpcomingFilter(aircraft.nextRecommendedServiceDate, "next-30") ||
        aircraft.recommendations.some((rec) => isDateInUpcomingFilter(rec.dueDate, "next-30"))
    )
    .slice(0, 5);
  const upcomingServiceCount = upcomingServices.reduce(
    (total, aircraft) =>
      total +
      (isDateInUpcomingFilter(aircraft.nextRecommendedServiceDate, "next-30") ? 1 : 0) +
      aircraft.recommendations.filter((rec) => isDateInUpcomingFilter(rec.dueDate, "next-30")).length,
    0
  );
  const overdueServiceCount = upcomingServices.reduce(
    (total, aircraft) =>
      total +
      (isDateInUpcomingFilter(aircraft.nextRecommendedServiceDate, "overdue") ? 1 : 0) +
      aircraft.recommendations.filter((rec) => isDateInUpcomingFilter(rec.dueDate, "overdue")).length,
    0
  );
  const nextFieldVisit = inProgressRows[0] ?? scheduledVisitRows[0] ?? pendingApprovalRows[0] ?? null;

  return (
    <div className="space-y-5 md:space-y-8">
      <section className="card p-4 md:hidden">
        <p className="text-sm font-semibold uppercase text-zinc-500">JetGlow Field</p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-950">Today&apos;s Work</h1>
        <p className="mt-2 text-sm text-zinc-600">Open the aircraft or visit you need in one tap.</p>
        <div className="mt-4">
          {nextFieldVisit ? (
            <FieldVisitCard visit={nextFieldVisit} />
          ) : (
            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-4">
              <p className="font-semibold text-zinc-950">No active field visit</p>
              <p className="mt-1 text-sm text-zinc-600">Start from an aircraft profile or propose a service visit.</p>
            </div>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <MobileQuickAction href="/aircraft" label="Find Aircraft" icon={<Plane className="h-5 w-5" />} />
          <MobileQuickAction href="/service-visits/new" label="Propose Visit" icon={<Plus className="h-5 w-5" />} />
          <MobileQuickAction href="/service-visits?filter=in-progress" label="Active Visits" icon={<ClipboardCheck className="h-5 w-5" />} />
          <MobileQuickAction href="/calendar" label="Calendar" icon={<CalendarDays className="h-5 w-5" />} />
        </div>
      </section>

      <div className="hidden md:block">
        <SectionHeader
          title="Dashboard"
          description="JetGlow command center for aircraft condition maintenance, service approvals, field documentation, reports, and recommendations."
        />
      </div>

      <section className="grid grid-cols-2 gap-3 md:hidden">
        <FieldStat href="/service-visits?filter=in-progress" label="In Progress" value={inProgressVisits} icon={<ClipboardCheck className="h-5 w-5" />} />
        <FieldStat href="/service-visits?filter=scheduled" label="Scheduled" value={scheduledVisits} icon={<CalendarClock className="h-5 w-5" />} />
        <FieldStat href="/service-visits?filter=pending-client-approval" label="Approvals" value={pendingApprovalVisits + changeRequestedVisits} icon={<AlertTriangle className="h-5 w-5" />} />
        <FieldStat href="/recommendations?filter=upcoming" label="Upcoming" value={upcomingServiceCount} icon={<Wrench className="h-5 w-5" />} />
      </section>

      <section className="card hidden p-5 md:block">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-zinc-950">Quick Actions</h2>
            <p className="text-sm text-zinc-600">Jump directly into the common staff workflows.</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <QuickAction href="/aircraft/new" label="Add Aircraft" icon={<Plane className="h-4 w-4" />} />
          <QuickAction href="/clients/new" label="Add Client" icon={<Building2 className="h-4 w-4" />} />
          <QuickAction href="/service-visits/new" label="Propose Service Visit" icon={<Plus className="h-4 w-4" />} />
          <QuickAction href="/calendar" label="View Calendar" icon={<CalendarDays className="h-4 w-4" />} />
          <QuickAction href="/recommendations?filter=upcoming" label="Service Updates" icon={<CalendarClock className="h-4 w-4" />} />
          <QuickAction href="/recommendations?filter=open" label="Open Recommendations" icon={<Wrench className="h-4 w-4" />} />
          <QuickAction href="/reports" label="Reports" icon={<FileText className="h-4 w-4" />} />
        </div>
      </section>

      <section className="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total aircraft" value={totalAircraft} icon={<Plane className="h-5 w-5" />} href="/aircraft" />
        <StatCard label="Active service visits" value={activeVisits} icon={<ClipboardCheck className="h-5 w-5" />} href="/service-visits?filter=active" />
        <StatCard label="Pending client approvals" value={pendingApprovalVisits} icon={<AlertTriangle className="h-5 w-5" />} href="/service-visits?filter=pending-client-approval" />
        <StatCard label="Change requested" value={changeRequestedVisits} icon={<AlertTriangle className="h-5 w-5" />} href="/service-visits?filter=change-requested" />
        <StatCard label="Scheduled visits" value={scheduledVisits} icon={<CalendarClock className="h-5 w-5" />} href="/service-visits?filter=scheduled" />
        <StatCard label="In progress visits" value={inProgressVisits} icon={<ClipboardCheck className="h-5 w-5" />} href="/service-visits?filter=in-progress" />
        <StatCard label="Completed reports" value={completedReports} icon={<FileText className="h-5 w-5" />} href="/reports" />
        <StatCard label="Open recommendations" value={openRecommendations} icon={<Wrench className="h-5 w-5" />} href="/recommendations?filter=open" />
        <StatCard label="Service updates" value={upcomingServiceCount} icon={<CalendarClock className="h-5 w-5" />} href="/recommendations?filter=upcoming" />
        <StatCard label="Overdue services" value={overdueServiceCount} icon={<AlertTriangle className="h-5 w-5" />} href="/recommendations?filter=overdue" />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <DashboardPanel title="In Progress Visits" emptyText="No in-progress visits." viewAllHref="/service-visits?filter=in-progress">
          {inProgressRows.map((visit) => (
            <VisitRow
              key={visit.id}
              href={`/service-visits/${visit.id}`}
              visit={visit}
              detailLabel="Started"
              detailValue={formatDateTime(visit.actualStartedAt ?? visit.date)}
              actionLabel="Continue Documentation"
            />
          ))}
        </DashboardPanel>

        <DashboardPanel title="Scheduled Visits" emptyText="No scheduled visits." viewAllHref="/service-visits?filter=scheduled">
          {scheduledVisitRows.map((visit) => (
            <VisitRow
              key={visit.id}
              href={`/service-visits/${visit.id}`}
              visit={visit}
              detailLabel="Scheduled"
              detailValue={`${formatDateTime(visit.scheduledStartTime ?? visit.date)} • ${visit.serviceLocation}`}
              actionLabel="View Visit"
            />
          ))}
        </DashboardPanel>

        <DashboardPanel title="Service Approvals Needed" emptyText="No pending client approvals." viewAllHref="/service-visits?filter=pending-client-approval">
          {pendingApprovalRows.map((visit) => (
            <VisitRow
              key={visit.id}
              href={`/service-visits/${visit.id}`}
              visit={visit}
              detailLabel="Proposed"
              detailValue={formatDateTime(visit.scheduledStartTime ?? visit.date)}
              actionLabel="View Visit"
            />
          ))}
        </DashboardPanel>

        <DashboardPanel title="Service Updates" emptyText="No service updates due in the next 30 days." viewAllHref="/recommendations?filter=upcoming">
          {upcomingServiceItems.map((aircraft) => (
            <article key={aircraft.id} className="rounded-md border border-zinc-200 p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <Link href={`/aircraft/${aircraft.id}`} className="min-w-0 flex-1">
                  <AircraftTitleHeader
                    aircraftImageUrl={aircraft.aircraftImageUrl}
                    tailNumber={aircraft.tailNumber}
                    make={aircraft.make}
                    model={aircraft.model}
                    clientName={aircraft.client.companyName}
                    subtitle={`Due ${formatDate(nextUpcomingDueDate(aircraft))}`}
                    programType={aircraft.programType}
                    size="compact"
                  />
                </Link>
                <ButtonLink href={`/service-visits/new?aircraftId=${aircraft.id}`} className="min-h-12">
                  Propose Service Visit
                </ButtonLink>
              </div>
              <p className="mt-3 text-sm text-zinc-600">{nextRecommendedServiceTitle(aircraft)}</p>
            </article>
          ))}
        </DashboardPanel>

        <DashboardPanel title="Open Recommendations" emptyText="No high-priority open recommendations." viewAllHref="/recommendations?filter=open">
          {highPriorityRecommendations.map((rec) => (
            <Link key={rec.id} href={`/aircraft/${rec.aircraftId}`} className="block rounded-md border border-zinc-200 p-4 transition hover:border-jet-gold hover:bg-zinc-50">
              <AircraftTitleHeader
                aircraftImageUrl={rec.aircraft.aircraftImageUrl}
                tailNumber={rec.aircraft.tailNumber}
                make={rec.aircraft.make}
                model={rec.aircraft.model}
                clientName={rec.aircraft.client.companyName}
                subtitle={rec.title}
                statusBadge={<span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">{formatStatus(rec.priority)}</span>}
                size="compact"
              />
              <p className="mt-3 text-sm text-zinc-600">{rec.description}</p>
              <p className="mt-2 text-xs font-semibold uppercase text-zinc-500">Due {formatDate(rec.dueDate)}</p>
            </Link>
          ))}
        </DashboardPanel>
      </section>
    </div>
  );
}

function QuickAction({ href, label, icon }: { href: string; label: string; icon: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex min-h-12 items-center justify-between gap-3 rounded-md border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:border-jet-gold hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-jet-gold"
    >
      <span className="flex items-center gap-2">
        <span className="text-jet-gold">{icon}</span>
        {label}
      </span>
      <ArrowRight className="h-4 w-4 text-zinc-400" />
    </Link>
  );
}

function MobileQuickAction({ href, label, icon }: { href: string; label: string; icon: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex min-h-20 flex-col justify-between rounded-md border border-zinc-200 bg-white p-3 text-sm font-semibold text-zinc-950 shadow-soft transition hover:border-jet-gold focus:outline-none focus:ring-2 focus:ring-jet-gold"
    >
      <span className="text-jet-gold">{icon}</span>
      <span className="flex items-center justify-between gap-2">
        {label}
        <ArrowRight className="h-4 w-4 text-zinc-400" />
      </span>
    </Link>
  );
}

function FieldStat({ href, label, value, icon }: { href: string; label: string; value: number; icon: ReactNode }) {
  return (
    <Link href={href} className="card block p-4 transition hover:border-jet-gold focus:outline-none focus:ring-2 focus:ring-jet-gold">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase text-zinc-500">{label}</p>
        <span className="text-jet-gold">{icon}</span>
      </div>
      <p className="mt-3 text-3xl font-semibold text-zinc-950">{value}</p>
    </Link>
  );
}

function FieldVisitCard({
  visit
}: {
  visit: {
    id: string;
    aircraft: { aircraftImageUrl?: string | null; tailNumber: string; make: string; model: string };
    client: { companyName: string };
    serviceTypes: string[];
    serviceLocation: string;
    scheduledStartTime?: Date | string | null;
    actualStartedAt?: Date | string | null;
    date: Date | string;
    status: string;
  };
}) {
  const time = visit.actualStartedAt ?? visit.scheduledStartTime ?? visit.date;
  return (
    <Link href={`/service-visits/${visit.id}`} className="block rounded-md border border-black bg-black p-4 text-white shadow-soft transition hover:border-jet-gold focus:outline-none focus:ring-2 focus:ring-jet-gold">
      <AircraftTitleHeader
        aircraftImageUrl={visit.aircraft.aircraftImageUrl}
        tailNumber={visit.aircraft.tailNumber}
        make={visit.aircraft.make}
        model={visit.aircraft.model}
        clientName={visit.client.companyName}
        subtitle={`${formatStatus(visit.status)} - ${formatDateTime(time)} - ${visit.serviceLocation}`}
        size="compact"
        className="[&_h1]:text-white [&_p]:text-zinc-300"
      />
      <div className="mt-4 flex min-h-12 items-center justify-between rounded-md bg-jet-gold px-4 text-sm font-semibold text-black">
        Continue Visit
        <ArrowRight className="h-4 w-4" />
      </div>
      {visit.serviceTypes.length ? <p className="mt-3 line-clamp-2 text-sm text-zinc-300">{visit.serviceTypes.join(", ")}</p> : null}
    </Link>
  );
}

function DashboardPanel({
  title,
  emptyText,
  viewAllHref,
  children
}: {
  title: string;
  emptyText: string;
  viewAllHref: string;
  children: ReactNode;
}) {
  const hasItems = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-zinc-950">{title}</h2>
        <Link href={viewAllHref} className="text-sm font-semibold text-zinc-700 hover:text-black">
          View all
        </Link>
      </div>
      <div className="mt-4 space-y-3">
        {hasItems ? children : <p className="rounded-md bg-zinc-50 p-4 text-sm text-zinc-600">{emptyText}</p>}
      </div>
    </section>
  );
}

function VisitRow({
  href,
  visit,
  detailLabel,
  detailValue,
  actionLabel
}: {
  href: string;
  visit: {
    aircraft: { aircraftImageUrl?: string | null; tailNumber: string; make: string; model: string };
    client: { companyName: string };
    technician?: { name: string | null } | null;
    serviceTypes: string[];
    status: string;
  };
  detailLabel: string;
  detailValue: string;
  actionLabel: string;
}) {
  return (
    <Link href={href} className="block rounded-md border border-zinc-200 p-4 transition hover:border-jet-gold hover:bg-zinc-50">
      <AircraftTitleHeader
        aircraftImageUrl={visit.aircraft.aircraftImageUrl}
        tailNumber={visit.aircraft.tailNumber}
        make={visit.aircraft.make}
        model={visit.aircraft.model}
        clientName={visit.client.companyName}
        subtitle={visit.serviceTypes.join(", ") || "No services selected"}
        statusBadge={<span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">{formatStatus(visit.status)}</span>}
        size="compact"
      />
      <div className="mt-3 flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-zinc-600">
          <span className="font-semibold text-zinc-800">{detailLabel}:</span> {detailValue}
          {visit.technician?.name ? ` • ${visit.technician.name}` : ""}
        </p>
        <span className="inline-flex items-center gap-1 font-semibold text-zinc-950">
          {actionLabel}
          <ArrowRight className="h-4 w-4 text-jet-gold" />
        </span>
      </div>
    </Link>
  );
}

function nextUpcomingDueDate(aircraft: {
  nextRecommendedServiceDate?: Date | null;
  recommendations: { dueDate: Date | null }[];
}) {
  return [aircraft.nextRecommendedServiceDate, ...aircraft.recommendations.map((rec) => rec.dueDate)]
    .filter((date): date is Date => Boolean(date) && isDateInUpcomingFilter(date, "next-30"))
    .sort((a, b) => a.getTime() - b.getTime())[0] ?? null;
}

function nextRecommendedServiceTitle(aircraft: {
  nextRecommendedServiceDate?: Date | null;
  recommendedServiceType?: string | null;
  recommendations: { dueDate: Date | null; title: string; recommendedServiceType?: string | null }[];
}) {
  const recommendation = aircraft.recommendations
    .filter((rec) => isDateInUpcomingFilter(rec.dueDate, "next-30"))
    .sort((a, b) => (a.dueDate?.getTime() ?? Number.MAX_SAFE_INTEGER) - (b.dueDate?.getTime() ?? Number.MAX_SAFE_INTEGER))[0];

  if (recommendation) return recommendation.recommendedServiceType || recommendation.title;
  if (aircraft.recommendedServiceType) return aircraft.recommendedServiceType;
  return aircraft.nextRecommendedServiceDate ? "Aircraft next recommended service date" : "Recommended service";
}

function formatDateTime(value?: Date | string | null) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}
