import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/auth";

export default async function PendingApprovalPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "PENDING_APPROVAL") redirect(user.role === "CLIENT_VIEWER" ? "/client-portal" : "/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-10">
      <section className="w-full max-w-lg rounded-lg border border-zinc-200 bg-white p-6 text-center shadow-soft">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-jet-gold">JetGlow</p>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-950">Account Pending Approval</h1>
        <p className="mt-3 text-sm text-zinc-700">
          Your JetGlow account is pending approval. Please contact an administrator for access.
        </p>
        <p className="mt-4 rounded-md bg-zinc-50 p-3 text-sm text-zinc-600">{user.email}</p>
        <div className="mt-6 flex justify-center">
          <LogoutButton />
        </div>
      </section>
    </main>
  );
}
