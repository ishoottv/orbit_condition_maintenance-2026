import { prisma } from "@/lib/prisma";

export type ReportInspectionPhase = "PRE_INSPECTION" | "POST_INSPECTION" | "COMBINED";

export async function getReportVisit(serviceVisitId: string, inspectionPhase: ReportInspectionPhase = "COMBINED") {
  // Production storage hardening: when the Supabase bucket is private, hydrate
  // client-visible photos with short-lived signed URLs before rendering reports.
  return prisma.serviceVisit.findUnique({
    where: { id: serviceVisitId },
    include: {
      aircraft: { include: { client: true } },
      client: true,
      technician: true,
      conditionScores: {
        where: inspectionPhase === "COMBINED" ? undefined : { inspectionPhase },
        orderBy: [{ inspectionPhase: "asc" }, { category: "asc" }],
        include: {
          photos: {
            where: { clientVisible: true },
            orderBy: [{ stage: "asc" }, { createdAt: "asc" }]
          }
        }
      },
      photos: {
        where: { clientVisible: true, conditionScoreId: null },
        orderBy: [{ stage: "asc" }, { createdAt: "asc" }]
      },
      recommendations: {
        where: { clientVisible: true },
        orderBy: [{ priority: "desc" }, { dueDate: "asc" }]
      },
      reports: true
    }
  });
}
