"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeletePhotoButton({ photoId }: { photoId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function removePhoto() {
    if (!window.confirm("Remove this photo from the condition score?")) return;
    setLoading(true);
    const response = await fetch(`/api/photos/${photoId}`, { method: "DELETE" });
    setLoading(false);
    if (!response.ok) {
      const result = await response.json().catch(() => null);
      window.alert(result?.error || "Photo could not be removed.");
      return;
    }
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={removePhoto}
      disabled={loading}
      className="min-h-11 rounded-md border border-red-200 bg-white px-3 text-sm font-semibold text-red-700 disabled:opacity-60"
    >
      {loading ? "Removing..." : "Remove"}
    </button>
  );
}
