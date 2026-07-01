"use client";

import { useEffect, useState } from "react";
import { AircraftThumbnail } from "@/components/AircraftThumbnail";
import { aircraftImageAccept } from "@/lib/aircraft-image-config";

export function AircraftImageField({
  currentImageUrl,
  tailNumber
}: {
  currentImageUrl?: string | null;
  tailNumber?: string | null;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImageUrl ?? null);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl((previousUrl) => {
      if (previousUrl?.startsWith("blob:")) URL.revokeObjectURL(previousUrl);
      return nextUrl;
    });
  }

  return (
    <div className="sm:col-span-2">
      <span className="label">Aircraft profile image</span>
      <div className="mt-2 grid gap-4 md:grid-cols-[220px_1fr] md:items-center">
        <AircraftThumbnail src={previewUrl} alt={`${tailNumber ?? "Aircraft"} profile image`} size="md" />
        <label className="flex min-h-28 cursor-pointer flex-col justify-center rounded-md border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-5 text-sm transition hover:border-jet-gold">
          <span className="font-semibold text-zinc-950">{currentImageUrl ? "Replace aircraft image" : "Upload aircraft image"}</span>
          <span className="mt-1 text-zinc-500">Use one representative exterior photo. JPG, PNG, WebP, HEIC, and HEIF are supported.</span>
          <input name="aircraftImage" type="file" accept={aircraftImageAccept} capture="environment" className="mt-3 text-sm" onChange={onChange} />
          {previewUrl ? <span className="mt-2 text-xs font-medium text-zinc-600">Preview ready. Save aircraft to upload.</span> : null}
        </label>
      </div>
    </div>
  );
}
