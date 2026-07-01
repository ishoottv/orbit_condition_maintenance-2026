import { notFound, redirect } from "next/navigation";
import { ClientForm } from "@/components/ClientForm";
import { SectionHeader } from "@/components/SectionHeader";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["ADMIN"]);
  const { id } = await params;
  const client = await prisma.client.findUnique({ where: { id } });
  if (!client) notFound();

  async function updateClient(formData: FormData) {
    "use server";
    await requireUser(["ADMIN"]);
    await prisma.client.update({
      where: { id },
      data: {
        companyName: String(formData.get("companyName")),
        contactName: String(formData.get("contactName")),
        email: String(formData.get("email")),
        phone: optional(formData.get("phone")),
        billingAddress: optional(formData.get("billingAddress")),
        notes: optional(formData.get("notes")),
        jobberClientId: optional(formData.get("jobberClientId"))
      }
    });
    // Phase 2: enqueue Jobber client sync/webhook reconciliation here.
    redirect(`/clients/${id}`);
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Edit Client" description={client.companyName} />
      <ClientForm action={updateClient} client={client} />
    </div>
  );
}

function optional(value: FormDataEntryValue | null) {
  const stringValue = String(value ?? "").trim();
  return stringValue.length ? stringValue : null;
}
