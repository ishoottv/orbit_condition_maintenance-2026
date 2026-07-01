import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { SectionHeader } from "@/components/SectionHeader";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ClientsPage() {
  await requireUser(["ADMIN", "TECHNICIAN"]);
  const clients = await prisma.client.findMany({
    orderBy: { companyName: "asc" },
    include: { aircraft: true, serviceVisits: true }
  });

  return (
    <div className="space-y-6">
      <SectionHeader title="Clients" description="Manage flight departments, owners, and client portal assignments." actions={<ButtonLink href="/clients/new">Add client</ButtonLink>} />
      {clients.length === 0 ? (
        <EmptyState title="No clients yet" description="Add your first client to begin assigning aircraft and visits." actionHref="/clients/new" actionLabel="Add client" />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Aircraft</th>
                  <th className="px-4 py-3">Visits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {clients.map((client) => (
                  <tr key={client.id}>
                    <td className="px-4 py-3 font-medium text-zinc-950">
                      <Link href={`/clients/${client.id}`} className="hover:underline">
                        {client.companyName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-zinc-700">{client.contactName}</td>
                    <td className="px-4 py-3 text-zinc-700">{client.email}</td>
                    <td className="px-4 py-3 text-zinc-700">{client.aircraft.length}</td>
                    <td className="px-4 py-3 text-zinc-700">{client.serviceVisits.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
