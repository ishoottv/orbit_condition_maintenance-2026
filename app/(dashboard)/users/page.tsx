import { revalidatePath } from "next/cache";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/Button";
import { assignableUserRoles } from "@/lib/constants";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";

export default async function UsersPage() {
  await requireUser(["ADMIN"]);

  const [users, clients] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: "desc" }, { createdAt: "desc" }],
      include: { client: true }
    }),
    prisma.client.findMany({ orderBy: { companyName: "asc" } })
  ]);

  async function approveUser(formData: FormData) {
    "use server";
    await requireUser(["ADMIN"]);

    const userId = String(formData.get("userId"));
    const role = String(formData.get("role"));
    const clientIdValue = String(formData.get("clientId") ?? "");
    const clientId = role === "CLIENT_VIEWER" ? clientIdValue || null : null;

    if (!assignableUserRoles.includes(role as never)) {
      throw new Error("Invalid role assignment");
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        role: role as never,
        clientId
      }
    });

    revalidatePath("/users");
  }

  const pendingCount = users.filter((user) => user.role === "PENDING_APPROVAL").length;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="User Access"
        description="Approve Google sign-ins and assign the least-privilege role needed for JetGlow access."
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm font-medium text-zinc-500">Pending approval</p>
          <p className="mt-3 text-3xl font-semibold text-zinc-950">{pendingCount}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-zinc-500">Approved users</p>
          <p className="mt-3 text-3xl font-semibold text-zinc-950">{users.length - pendingCount}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-zinc-500">Client viewers</p>
          <p className="mt-3 text-3xl font-semibold text-zinc-950">{users.filter((user) => user.role === "CLIENT_VIEWER").length}</p>
        </div>
      </section>

      <section className="grid gap-4">
        {users.map((user) => (
          <article key={user.id} className="card p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-zinc-950">{user.name}</h2>
                  <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">
                    {user.role.replaceAll("_", " ")}
                  </span>
                </div>
                <p className="mt-1 text-sm text-zinc-600">{user.email}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Client: {user.client?.companyName ?? "None"} - Created {formatDate(user.createdAt)}
                </p>
              </div>

              <form action={approveUser} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] lg:min-w-[520px]">
                <input type="hidden" name="userId" value={user.id} />
                <select name="role" className="field" defaultValue={user.role}>
                  {assignableUserRoles.map((role) => (
                    <option key={role} value={role}>
                      {role === "PENDING_APPROVAL" ? "Suspend / pending approval" : role.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
                <select name="clientId" className="field" defaultValue={user.clientId ?? ""}>
                  <option value="">No client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.companyName}
                    </option>
                  ))}
                </select>
                <Button>Save access</Button>
              </form>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
