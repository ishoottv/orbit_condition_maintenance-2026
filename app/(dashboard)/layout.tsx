import Link from "next/link";
import { CalendarDays, Plane, ClipboardList, Users, Gauge, FileText, Wrench, Files, UserCog, Database } from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";
import { MobileAppShell } from "@/components/MobileAppShell";
import { requireUser } from "@/lib/auth";
import { cn, initials } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: Gauge, roles: ["ADMIN", "TECHNICIAN"] },
  { href: "/clients", label: "Clients", icon: Users, roles: ["ADMIN", "TECHNICIAN"] },
  { href: "/aircraft", label: "Aircraft", icon: Plane, roles: ["ADMIN", "TECHNICIAN"] },
  { href: "/service-visits", label: "Visits", icon: ClipboardList, roles: ["ADMIN", "TECHNICIAN"] },
  { href: "/service-visits/new", label: "Propose Visit", icon: ClipboardList, roles: ["ADMIN", "TECHNICIAN"] },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, roles: ["ADMIN", "TECHNICIAN"] },
  { href: "/recommendations?filter=upcoming", label: "Upcoming Services", icon: CalendarDays, roles: ["ADMIN", "TECHNICIAN"] },
  { href: "/recommendations", label: "Recommendations", icon: Wrench, roles: ["ADMIN", "TECHNICIAN"] },
  { href: "/reports", label: "Reports", icon: Files, roles: ["ADMIN", "TECHNICIAN"] },
  { href: "/aircraft-models", label: "Aircraft Models", icon: Database, roles: ["ADMIN"] },
  { href: "/users", label: "Users", icon: UserCog, roles: ["ADMIN"] },
  { href: "/client-portal", label: "Client Portal", icon: FileText, roles: ["ADMIN", "TECHNICIAN", "CLIENT_VIEWER"] }
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const visibleNav = nav.filter((item) => item.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-zinc-50">
      <MobileAppShell user={{ name: user.name, role: user.role }} />
      <header className="sticky top-0 z-20 hidden border-b border-zinc-200 bg-white/95 backdrop-blur md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-black font-bold text-jet-gold">JG</div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-500">JetGlow</p>
              <p className="text-base font-semibold text-zinc-950">Orbit</p>
            </div>
          </Link>
          <div className="hidden items-center gap-3 md:flex">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold">
              {initials(user.name)}
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-zinc-950">{user.name}</p>
              <p className="text-xs text-zinc-500">{user.role.replaceAll("_", " ")}</p>
            </div>
            <LogoutButton />
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100")}
              >
                <Icon className="h-4 w-4 text-jet-gold" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:py-8 md:pb-8">{children}</main>
    </div>
  );
}
