"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarDays, FileText, Gauge, Grid3X3, Menu, Plane, Settings, UserCog, Users, Wrench, X, ClipboardList, Database } from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";
import { cn, initials } from "@/lib/utils";

type MobileUser = {
  name: string;
  role: string;
};

const staffTabs = [
  { href: "/dashboard", label: "Dashboard", icon: Gauge },
  { href: "/aircraft", label: "Aircraft", icon: Plane },
  { href: "/service-visits", label: "Visits", icon: ClipboardList },
  { href: "/calendar", label: "Calendar", icon: CalendarDays }
];

const clientTabs = [
  { href: "/client-portal", label: "Portal", icon: Gauge },
  { href: "/client-portal#aircraft", label: "Aircraft", icon: Plane },
  { href: "/client-portal#reports", label: "Reports", icon: FileText },
  { href: "/client-portal#recommendations", label: "Recs", icon: Wrench }
];

export function MobileAppShell({ user }: { user: MobileUser }) {
  const pathname = usePathname();
  const isClientViewer = user.role === "CLIENT_VIEWER";
  const isAdmin = user.role === "ADMIN";
  const tabs = isClientViewer ? clientTabs : staffTabs;
  const title = pageTitle(pathname, isClientViewer);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur md:hidden">
        <div className="flex min-h-16 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)]">
          <Link href={isClientViewer ? "/client-portal" : "/dashboard"} className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-black font-bold text-jet-gold">JG</div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">JetGlow</p>
              <h1 className="truncate text-base font-semibold text-zinc-950">{title}</h1>
            </div>
          </Link>
          <MobileMoreMenu user={user} isAdmin={isAdmin} isClientViewer={isClientViewer} />
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {tabs.map((item) => (
            <MobileTab key={item.href} href={item.href} label={item.label} icon={item.icon} active={isActive(pathname, item.href)} />
          ))}
          <MobileMoreMenu user={user} isAdmin={isAdmin} isClientViewer={isClientViewer} tabMode />
        </div>
      </nav>
    </>
  );
}

function MobileMoreMenu({
  user,
  isAdmin,
  isClientViewer,
  tabMode = false
}: {
  user: MobileUser;
  isAdmin: boolean;
  isClientViewer: boolean;
  tabMode?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          tabMode
            ? "flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 px-1 text-xs font-semibold text-zinc-700"
            : "flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-800"
        )}
        aria-label="Open mobile menu"
      >
        {tabMode ? (
          <>
            <Grid3X3 className="h-5 w-5 text-jet-gold" />
            <span>More</span>
          </>
        ) : (
          <Menu className="h-5 w-5" />
        )}
      </button>
      {open ? (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-sm font-bold text-zinc-950">{initials(user.name)}</div>
            <div>
              <p className="font-semibold text-zinc-950">{user.name}</p>
              <p className="text-xs font-semibold uppercase text-zinc-500">{user.role.replaceAll("_", " ")}</p>
            </div>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-800" aria-label="Close mobile menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 grid gap-3">
          {isClientViewer ? (
            <>
              <MobileMenuLink href="/client-portal" label="Client Portal" icon={Gauge} />
              <MobileMenuLink href="/client-portal#aircraft" label="Aircraft" icon={Plane} />
              <MobileMenuLink href="/client-portal#reports" label="Reports" icon={FileText} />
              <MobileMenuLink href="/client-portal#recommendations" label="Recommendations" icon={Wrench} />
            </>
          ) : (
            <>
              <MobileMenuLink href="/clients" label="Clients" icon={Users} />
              <MobileMenuLink href="/recommendations?filter=upcoming" label="Upcoming Services" icon={CalendarDays} />
              <MobileMenuLink href="/recommendations" label="Recommendations" icon={Wrench} />
              <MobileMenuLink href="/reports" label="Reports" icon={FileText} />
              {isAdmin ? <MobileMenuLink href="/users" label="Users" icon={UserCog} /> : null}
              {isAdmin ? <MobileMenuLink href="/aircraft-models" label="Aircraft Models" icon={Database} /> : null}
            </>
          )}
          <div className="mt-3 rounded-md border border-zinc-200 p-3">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-700">
              <Settings className="h-4 w-4 text-jet-gold" />
              Settings / Sign Out
            </div>
            <LogoutButton />
          </div>
        </div>
      </div>
      ) : null}
    </>
  );
}

function MobileTab({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Gauge; active: boolean }) {
  return (
    <Link href={href} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-semibold", active ? "text-black" : "text-zinc-600")}>
      <Icon className={cn("h-5 w-5", active ? "text-black" : "text-jet-gold")} />
      <span>{label}</span>
    </Link>
  );
}

function MobileMenuLink({ href, label, icon: Icon }: { href: string; label: string; icon: typeof Gauge }) {
  return (
    <Link href={href} className="flex min-h-14 items-center justify-between rounded-md border border-zinc-200 bg-white px-4 text-base font-semibold text-zinc-950">
      <span className="flex items-center gap-3">
        <Icon className="h-5 w-5 text-jet-gold" />
        {label}
      </span>
      <span className="text-zinc-400">›</span>
    </Link>
  );
}

function isActive(pathname: string, href: string) {
  const base = href.split("#")[0].split("?")[0];
  if (base === "/dashboard") return pathname === "/dashboard";
  if (base === "/client-portal") return pathname === "/client-portal";
  return pathname === base || pathname.startsWith(`${base}/`);
}

function pageTitle(pathname: string, isClientViewer: boolean) {
  if (isClientViewer) return "Client Portal";
  if (pathname.startsWith("/aircraft")) return "Aircraft";
  if (pathname.startsWith("/service-visits")) return "Visits";
  if (pathname.startsWith("/calendar")) return "Calendar";
  if (pathname.startsWith("/recommendations")) return "Recommendations";
  if (pathname.startsWith("/reports")) return "Reports";
  if (pathname.startsWith("/clients")) return "Clients";
  return "Orbit";
}
