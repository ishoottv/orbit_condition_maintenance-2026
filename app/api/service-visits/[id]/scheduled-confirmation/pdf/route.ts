import { pdf } from "@react-pdf/renderer";
import { NextResponse } from "next/server";
import { canAccessScheduledVisit } from "@/lib/access-control";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ScheduledServiceConfirmationDocument } from "@/lib/scheduled-service-pdf";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN", "TECHNICIAN", "CLIENT_VIEWER"]);
  const { id } = await params;
  const visit = await prisma.serviceVisit.findUnique({
    where: { id },
    include: { aircraft: true, client: true, technician: true, calendarEvent: true }
  });

  if (!visit) return NextResponse.json({ error: "Scheduled service not found" }, { status: 404 });
  if (!canAccessScheduledVisit(user, visit)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const blob = await pdf(ScheduledServiceConfirmationDocument({ visit })).toBlob();
  const buffer = Buffer.from(await blob.arrayBuffer());

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${visit.aircraft.tailNumber}-scheduled-service-confirmation.pdf"`
    }
  });
}
