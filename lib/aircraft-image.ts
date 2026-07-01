import { createClient } from "@supabase/supabase-js";
import { readdirSync, statSync } from "node:fs";
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { allowedAircraftImageExtensions } from "@/lib/aircraft-image-config";

export type AircraftImageData = {
  aircraftImageUrl?: string | null;
  aircraftImagePath?: string | null;
  aircraftImageUploadedAt?: Date | null;
};

export async function aircraftImageDataFromForm(formData: FormData, aircraftId: string): Promise<AircraftImageData> {
  const file = formData.get("aircraftImage");
  if (!(file instanceof File) || file.size === 0) return {};
  if (!isAllowedAircraftImageFile(file)) {
    throw new Error("Aircraft profile image must be a JPG, PNG, WebP, HEIC, or HEIF file.");
  }

  const bucket = process.env.SUPABASE_AIRCRAFT_IMAGE_BUCKET || process.env.SUPABASE_STORAGE_BUCKET || "service-visit-photos";
  const safeName = safeAircraftImageFileName(file.name);
  const storagePath = `aircraft-profile-images/${aircraftId}/main-${Date.now()}-${safeName}`;
  const contentType = file.type || contentTypeFromFileName(file.name);

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const publicPath = await writeLocalDemoAircraftImage(aircraftId, safeName, buffer);
    return {
      aircraftImageUrl: publicPath,
      aircraftImagePath: publicPath.replace(/^\//, ""),
      aircraftImageUploadedAt: new Date()
    };
  }

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const upload = await supabase.storage.from(bucket).upload(storagePath, file, {
    contentType,
    upsert: true
  });

  if (upload.error) throw new Error(upload.error.message);

  // TODO(production): Phase 1 uses public URLs for simple demos. Before real
  // client launch, use a private bucket and hydrate aircraft thumbnails with
  // short-lived signed URLs scoped to the requesting user's client access.
  const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);

  return {
    aircraftImageUrl: data.publicUrl,
    aircraftImagePath: storagePath,
    aircraftImageUploadedAt: new Date()
  };
}

export function isAllowedAircraftImageFile(file: File) {
  if (file.type.startsWith("image/")) return true;
  const lowerName = file.name.toLowerCase();
  return allowedAircraftImageExtensions.some((extension) => lowerName.endsWith(extension));
}

export function safeAircraftImageFileName(fileName: string) {
  const safeName = fileName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return safeName || "aircraft-image.jpg";
}

function contentTypeFromFileName(fileName: string) {
  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith(".png")) return "image/png";
  if (lowerName.endsWith(".webp")) return "image/webp";
  if (lowerName.endsWith(".heic")) return "image/heic";
  if (lowerName.endsWith(".heif")) return "image/heif";
  return "image/jpeg";
}

async function writeLocalDemoAircraftImage(aircraftId: string, safeName: string, buffer: Buffer) {
  const relativeDirectory = path.join("demo-uploads", "aircraft-profile-images", aircraftId);
  const absoluteDirectory = path.join(process.cwd(), "public", relativeDirectory);
  await mkdir(absoluteDirectory, { recursive: true });

  const existingFiles = await readdir(absoluteDirectory).catch(() => []);
  await Promise.all(
    existingFiles
      .filter((fileName) => fileName.startsWith("main-"))
      .map((fileName) => unlink(path.join(absoluteDirectory, fileName)).catch(() => undefined))
  );

  const fileName = `main-${Date.now()}-${safeName}`;
  await writeFile(path.join(absoluteDirectory, fileName), buffer);
  return `/${relativeDirectory}/${fileName}`.replaceAll(path.sep, "/");
}

export async function latestLocalDemoAircraftImageUrl(aircraftId: string) {
  const relativeDirectory = path.join("demo-uploads", "aircraft-profile-images", aircraftId);
  const absoluteDirectory = path.join(process.cwd(), "public", relativeDirectory);
  const files = await readdir(absoluteDirectory).catch(() => []);
  const latest = files
    .filter((fileName) => fileName.startsWith("main-") && !fileName.endsWith(".deleted"))
    .sort()
    .at(-1);

  return latest ? `/${path.join(relativeDirectory, latest)}`.replaceAll(path.sep, "/") : null;
}

export function latestLocalDemoAircraftImageUrlSync(aircraftId: string) {
  return latestLocalDemoAircraftImageDataSync(aircraftId).aircraftImageUrl ?? null;
}

export function latestLocalDemoAircraftImageDataSync(aircraftId: string): AircraftImageData {
  const relativeDirectory = path.join("demo-uploads", "aircraft-profile-images", aircraftId);
  const absoluteDirectory = path.join(process.cwd(), "public", relativeDirectory);
  let files: string[] = [];
  try {
    files = readdirSync(absoluteDirectory);
  } catch {
    return {};
  }

  const latest = files.filter((fileName) => fileName.startsWith("main-")).sort().at(-1);
  if (!latest) return {};

  const aircraftImageUrl = `/${path.join(relativeDirectory, latest)}`.replaceAll(path.sep, "/");
  const aircraftImagePath = aircraftImageUrl.replace(/^\//, "");
  let aircraftImageUploadedAt: Date | null = null;
  try {
    aircraftImageUploadedAt = statSync(path.join(absoluteDirectory, latest)).mtime;
  } catch {
    aircraftImageUploadedAt = null;
  }

  return {
    aircraftImageUrl,
    aircraftImagePath,
    aircraftImageUploadedAt
  };
}
