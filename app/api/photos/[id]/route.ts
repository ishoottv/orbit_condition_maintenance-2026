import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { canUploadPhotos } from "@/lib/access-control";
import { prisma } from "@/lib/prisma";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN", "TECHNICIAN"]);
  if (!canUploadPhotos(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const photo = await prisma.photo.findUnique({ where: { id }, include: { serviceVisit: true } });
  if (!photo) return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  if (!photo.conditionScoreId) return NextResponse.json({ error: "Only condition score photos can be removed here." }, { status: 400 });
  if (photo.serviceVisit.archivedAt || photo.serviceVisit.deletedAt || photo.serviceVisit.status === "CANCELED") {
    return NextResponse.json({ error: "Photos cannot be removed from canceled, archived, or deleted visits." }, { status: 403 });
  }
  await prisma.photo.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
