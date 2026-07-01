import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { canUploadPhotos } from "@/lib/access-control";
import { photoClientVisibleForUpload, photoStoragePath } from "@/lib/photo-policy";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN", "TECHNICIAN"]);
  if (!canUploadPhotos(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const formData = await request.formData();
  const file = formData.get("file");
  const serviceVisitId = String(formData.get("serviceVisitId"));
  const aircraftId = String(formData.get("aircraftId"));
  const conditionScoreId = optional(formData.get("conditionScoreId"));
  const visit = await prisma.serviceVisit.findUnique({ where: { id: serviceVisitId } });

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }
  if (!visit || visit.archivedAt || visit.deletedAt || !["IN_PROGRESS", "COMPLETED", "REPORT_SENT"].includes(visit.status)) {
    return NextResponse.json({ error: "Photo uploads unlock after service is started." }, { status: 403 });
  }
  if (conditionScoreId) {
    const score = await prisma.conditionScore.findUnique({ where: { id: conditionScoreId } });
    if (!score || score.serviceVisitId !== serviceVisitId || score.aircraftId !== aircraftId) {
      return NextResponse.json({ error: "Condition score photo must match the selected service visit and aircraft." }, { status: 400 });
    }
  }

  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "service-visit-photos";
  const storagePath = photoStoragePath({ aircraftId, serviceVisitId, conditionScoreId, fileName: file.name });
  const clientVisible = photoClientVisibleForUpload(conditionScoreId, formData.get("clientVisible"));
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const dataUrl = `data:${file.type || "image/jpeg"};base64,${buffer.toString("base64")}`;
    const photo = await prisma.photo.create({
      data: {
        serviceVisitId,
        conditionScoreId,
        aircraftId,
        category: String(formData.get("category") || "Other"),
        stage: String(formData.get("stage") || "BEFORE") as never,
        caption: optional(formData.get("caption")),
        clientVisible,
        storageBucket: "local-demo",
        storagePath,
        publicUrl: dataUrl,
        uploadedById: user.id
      }
    });

    return NextResponse.json(photo);
  }

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const upload = await supabase.storage.from(bucket).upload(storagePath, file, {
    contentType: file.type,
    upsert: false
  });

  if (upload.error) {
    return NextResponse.json({ error: upload.error.message }, { status: 500 });
  }

  // MVP note: public URLs keep Phase 1 demos simple. For production, make the bucket private
  // and replace this with createSignedUrl plus short-lived URLs in report and portal views.
  const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);

  const photo = await prisma.photo.create({
    data: {
      serviceVisitId,
      conditionScoreId,
      aircraftId,
      category: String(formData.get("category") || "Other"),
      stage: String(formData.get("stage") || "BEFORE") as never,
      caption: optional(formData.get("caption")),
      clientVisible,
      storageBucket: bucket,
      storagePath,
      publicUrl: data.publicUrl,
      uploadedById: user.id
    }
  });

  return NextResponse.json(photo);
}

function optional(value: FormDataEntryValue | null) {
  const stringValue = String(value ?? "").trim();
  return stringValue.length ? stringValue : null;
}
