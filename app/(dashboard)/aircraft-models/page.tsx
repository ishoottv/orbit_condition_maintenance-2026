import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/Button";
import { SectionHeader } from "@/components/SectionHeader";
import { replaceAircraftModelsFromCsv } from "@/lib/aircraft-model-import";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AircraftModelsPage({ searchParams }: { searchParams: Promise<{ imported?: string; error?: string }> }) {
  await requireUser(["ADMIN"]);
  const { imported, error } = await searchParams;
  const [total, byType] = await Promise.all([
    prisma.aircraftModel.count(),
    prisma.aircraftModel.findMany({ orderBy: [{ aircraftType: "asc" }, { manufacturer: "asc" }, { model: "asc" }] })
  ]);
  const typeCounts = byType.reduce<Record<string, number>>((counts, row) => {
    counts[row.aircraftType] = (counts[row.aircraftType] ?? 0) + 1;
    return counts;
  }, {});

  async function uploadAircraftModels(formData: FormData) {
    "use server";
    await requireUser(["ADMIN"]);
    const file = formData.get("csv");
    if (!(file instanceof File) || file.size === 0) {
      redirect("/aircraft-models?error=Choose%20a%20CSV%20file%20to%20upload.");
    }
    try {
      const importedCount = await replaceAircraftModelsFromCsv(prisma, await file.text());
      revalidatePath("/aircraft-models");
      revalidatePath("/aircraft/new");
      redirect(`/aircraft-models?imported=${importedCount}`);
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Aircraft model CSV import failed.";
      redirect(`/aircraft-models?error=${encodeURIComponent(message)}`);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Aircraft Model Database"
        description="Admin-only lookup data for aircraft type, manufacturer, and model dropdowns. Aircraft records store plain text and do not depend on these rows."
      />

      {imported ? <p className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">Imported {imported} aircraft model rows.</p> : null}
      {error ? <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="card p-5 lg:col-span-2">
          <p className="text-sm font-medium text-zinc-500">Aircraft model rows</p>
          <p className="mt-3 text-3xl font-semibold text-zinc-950">{total}</p>
        </div>
        {["Single Engine", "Twin Engine", "Turboprop", "Jet", "Helicopter"].map((type) => (
          <div key={type} className="card p-5">
            <p className="text-sm font-medium text-zinc-500">{type}</p>
            <p className="mt-3 text-3xl font-semibold text-zinc-950">{typeCounts[type] ?? 0}</p>
          </div>
        ))}
      </section>

      <form action={uploadAircraftModels} className="card grid gap-4 p-5">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950">Upload Replacement CSV</h2>
          <p className="mt-1 text-sm text-zinc-600">The upload replaces the full `aircraft_models` table. Required columns: manufacturer, model, aircraft_type, source_url.</p>
        </div>
        <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 text-center transition hover:border-jet-gold">
          <Upload className="h-7 w-7 text-jet-gold" />
          <span className="mt-2 text-sm font-semibold text-zinc-950">Choose aircraft model CSV</span>
          <input name="csv" type="file" accept=".csv,text/csv" className="sr-only" required />
        </label>
        <div>
          <Button>Refresh aircraft model database</Button>
        </div>
      </form>

      <section className="card p-5">
        <h2 className="text-lg font-semibold text-zinc-950">Sample Rows</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs uppercase text-zinc-500">
              <tr>
                <th className="border-b border-zinc-200 py-2">Type</th>
                <th className="border-b border-zinc-200 py-2">Manufacturer</th>
                <th className="border-b border-zinc-200 py-2">Model</th>
                <th className="border-b border-zinc-200 py-2">Source</th>
              </tr>
            </thead>
            <tbody>
              {byType.slice(0, 25).map((row) => (
                <tr key={row.id}>
                  <td className="border-b border-zinc-100 py-2">{row.aircraftType}</td>
                  <td className="border-b border-zinc-100 py-2">{row.manufacturer}</td>
                  <td className="border-b border-zinc-100 py-2">{row.model}</td>
                  <td className="border-b border-zinc-100 py-2 text-zinc-500">{row.sourceUrl ?? "Not set"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
