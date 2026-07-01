"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/Button";
import { photoCategories, photoStages } from "@/lib/constants";

export function PhotoUploadForm({
  serviceVisitId,
  aircraftId,
  conditionScoreId,
  defaultCategory = "Exterior",
  compact = false
}: {
  serviceVisitId: string;
  aircraftId: string;
  conditionScoreId?: string;
  defaultCategory?: string;
  compact?: boolean;
}) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    formData.set("serviceVisitId", serviceVisitId);
    formData.set("aircraftId", aircraftId);
    if (conditionScoreId) formData.set("conditionScoreId", conditionScoreId);

    const response = await fetch("/api/photos/upload", { method: "POST", body: formData });
    setLoading(false);
    const result = response.ok ? null : await response.json().catch(() => null);
    setMessage(response.ok ? "Photo uploaded." : result?.error || "Photo upload failed.");
    if (response.ok) {
      event.currentTarget.reset();
      router.refresh();
    }
  }

  return (
    <form onSubmit={upload} className="grid gap-3 md:grid-cols-2">
      <label className={`flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-5 text-center transition hover:border-jet-gold md:col-span-2 ${compact ? "min-h-20" : "min-h-28"}`}>
        <Upload className="h-7 w-7 text-jet-gold" />
        <span className="mt-2 text-sm font-semibold text-zinc-950">{conditionScoreId ? "Tap to add condition photo" : "Tap to add service photo"}</span>
        <span className="mt-1 text-xs text-zinc-500">Use camera or photo library</span>
        <input name="file" type="file" accept="image/*" capture="environment" className="sr-only" required />
      </label>
      <select name="category" className="field" defaultValue={defaultCategory}>
        {!(photoCategories as readonly string[]).includes(defaultCategory) ? <option value={defaultCategory}>{defaultCategory}</option> : null}
        {photoCategories.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
      <select name="stage" className="field" defaultValue="BEFORE">
        {photoStages.map((stage) => (
          <option key={stage} value={stage}>
            {stage}
          </option>
        ))}
      </select>
      <input name="caption" className="field md:col-span-2" placeholder="Caption" />
      {conditionScoreId ? (
        <p className="rounded-md bg-white px-3 py-2 text-sm font-medium text-zinc-700">Condition photos are client-facing.</p>
      ) : (
        <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
          <input name="clientVisible" value="true" type="checkbox" defaultChecked className="h-5 w-5 accent-jet-gold" />
          Client-visible
        </label>
      )}
      <Button disabled={loading} className="min-h-12 gap-2">
        <Upload className="h-4 w-4" />
        {loading ? "Uploading..." : "Upload photo"}
      </Button>
      {message ? <p className="text-sm text-zinc-600 md:col-span-2">{message}</p> : null}
    </form>
  );
}
