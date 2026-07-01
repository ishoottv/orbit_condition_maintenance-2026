import { pdf } from "@react-pdf/renderer";
import { NextResponse } from "next/server";
import { ConditionReportDocument } from "@/lib/report-pdf";
import { getReportVisit } from "@/lib/report-data";
import { requireUser } from "@/lib/auth";
import { canAccessReportPdf } from "@/lib/access-control";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN", "TECHNICIAN", "CLIENT_VIEWER"]);
  const { id } = await params;
  const visit = await getReportVisit(id);

  if (!visit) return NextResponse.json({ error: "Report not found" }, { status: 404 });
  if (!canAccessReportPdf(user, visit)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const blob = await pdf(ConditionReportDocument({ visit })).toBlob();
  const buffer = Buffer.from(await blob.arrayBuffer());

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${visit.aircraft.tailNumber}-condition-report.pdf"`
    }
  });
}
