import { redirect } from "next/navigation";
import { ClientForm } from "@/components/ClientForm";
import { SectionHeader } from "@/components/SectionHeader";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NewClientPage() {
  await requireUser(["ADMIN"]);

  async function createClient(formData: FormData) {
    "use server";
    await requireUser(["ADMIN"]);
    await prisma.client.create({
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
    redirect("/clients");
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Add Client" description="Create a client record for aircraft ownership, service history, and portal access." />
      <ClientForm action={createClient} />
    </div>
  );
}

function optional(value: FormDataEntryValue | null) {
  const stringValue = String(value ?? "").trim();
  return stringValue.length ? stringValue : null;
}
