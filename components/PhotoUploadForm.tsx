"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Upload } from "lucide-react";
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
  const fileRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLSelectElement>(null);
  const stageRef = useRef<HTMLSelectElement>(null);
  const captionRef = useRef<HTMLInputElement>(null);
  const clientVisibleRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const isConditionPhoto = Boolean(conditionScoreId);

  async function uploadPhoto() {
    if (loading) return;
    setLoading(true);
    setMessage("");
    const file = fileRef.current?.files?.[0];
    if (!(file instanceof File) || file.size === 0) {
      setLoading(false);
      setMessage("Choose a photo to upload.");
      return;
    }
    const formData = new FormData();
    formData.set("file", file);
    formData.set("serviceVisitId", serviceVisitId);
    formData.set("aircraftId", aircraftId);
    if (conditionScoreId) formData.set("conditionScoreId", conditionScoreId);
    formData.set("category", isConditionPhoto ? defaultCategory : categoryRef.current?.value || defaultCategory);
    formData.set("stage", isConditionPhoto ? "CONCERN" : stageRef.current?.value || "BEFORE");
    if (!isConditionPhoto) {
      formData.set("caption", captionRef.current?.value || "");
      if (clientVisibleRef.current?.checked) formData.set("clientVisible", "true");
    }

    try {
      const response = await fetch("/api/photos/upload", { method: "POST", body: formData });
      const result = response.ok ? null : await response.json().catch(() => null);
      setMessage(response.ok ? "Photo uploaded." : result?.error || "Photo upload failed.");
      if (response.ok) {
        if (fileRef.current) fileRef.current.value = "";
        if (captionRef.current) captionRef.current.value = "";
        router.refresh();
      }
    } catch {
      setMessage("Photo upload failed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <label className={`flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-5 text-center transition hover:border-jet-gold md:col-span-2 ${compact ? "min-h-28" : "min-h-32"}`}>
        <Upload className="h-7 w-7 text-jet-gold" />
        <span className="mt-2 text-sm font-semibold text-zinc-950">{isConditionPhoto ? "Tap to add condition photo" : "Tap to add service photo"}</span>
        <span className="mt-1 text-xs text-zinc-500">{isConditionPhoto ? "Uploads automatically after selection" : "Use camera or photo library"}</span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(event) => {
            if (loading || !event.currentTarget.files?.length) return;
            void uploadPhoto();
          }}
        />
      </label>
      {!isConditionPhoto ? (
        <>
          <select ref={categoryRef} className="field" defaultValue={defaultCategory}>
            {!(photoCategories as readonly string[]).includes(defaultCategory) ? <option value={defaultCategory}>{defaultCategory}</option> : null}
            {photoCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <select ref={stageRef} className="field" defaultValue="BEFORE">
            {photoStages.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
          <input ref={captionRef} className="field md:col-span-2" placeholder="Caption" />
        </>
      ) : null}
      {isConditionPhoto ? (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 md:col-span-2">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jet-gold" />
          <p>
            <span className="font-semibold">Client-facing automatically.</span>
            <span className="block text-amber-900">These supporting photos can appear with this score in the client portal and report.</span>
          </p>
        </div>
      ) : (
        <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
          <input ref={clientVisibleRef} value="true" type="checkbox" defaultChecked className="h-5 w-5 accent-jet-gold" />
          Client-visible
        </label>
      )}
      {isConditionPhoto ? (
        <p aria-live="polite" className="rounded-md bg-zinc-50 p-3 text-center text-sm font-semibold text-zinc-700 md:col-span-2">
          {loading ? "Uploading photo..." : message || "Select a photo above. It uploads automatically."}
        </p>
      ) : (
        <Button type="button" disabled={loading} className="min-h-12 gap-2" onClick={() => void uploadPhoto()}>
          <Upload className="h-4 w-4" />
          {loading ? "Uploading..." : "Upload photo"}
        </Button>
      )}
      {!isConditionPhoto && message ? <p className="text-sm text-zinc-600 md:col-span-2">{message}</p> : null}
    </div>
  );
}
