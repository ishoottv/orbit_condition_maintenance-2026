import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { conditionCategories, reportDisclaimer } from "@/lib/constants";
import { formatDate, formatStatus } from "@/lib/utils";
import { getReportVisit, type ReportInspectionPhase } from "@/lib/report-data";

type ReportVisit = NonNullable<Awaited<ReturnType<typeof getReportVisit>>>;

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#111111", fontFamily: "Helvetica" },
  header: { borderBottomWidth: 3, borderBottomColor: "#ffbc00", paddingBottom: 16, marginBottom: 4 },
  reportHeaderRow: { flexDirection: "row", gap: 14, alignItems: "center" },
  aircraftImage: { width: 118, height: 74, objectFit: "cover" },
  reportHeaderText: { flex: 1, minWidth: 0 },
  brandRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { fontSize: 13, color: "#ffbc00", fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" },
  status: { backgroundColor: "#111111", color: "#ffbc00", paddingHorizontal: 8, paddingVertical: 4, fontSize: 9, fontWeight: 700 },
  title: { marginTop: 10, fontSize: 18, fontWeight: 700, lineHeight: 1.16 },
  subtitle: { marginTop: 6, fontSize: 10, color: "#52525b", lineHeight: 1.4 },
  section: { marginTop: 18, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#e4e4e7" },
  sectionTitle: { fontSize: 13, fontWeight: 700, marginBottom: 8 },
  subSectionTitle: { fontSize: 11, fontWeight: 700, marginTop: 8, marginBottom: 6 },
  summaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  summaryCard: { width: "48%", borderWidth: 1, borderColor: "#e4e4e7", padding: 8 },
  summaryLabel: { color: "#71717a", fontSize: 8, fontWeight: 700, textTransform: "uppercase" },
  summaryValue: { marginTop: 3, fontSize: 10, fontWeight: 700 },
  row: { flexDirection: "row", gap: 8, marginBottom: 5 },
  label: { width: 120, color: "#71717a", fontWeight: 700 },
  value: { flex: 1 },
  scoreRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#f4f4f5", paddingVertical: 5 },
  scoreCategory: { width: 150, fontWeight: 700 },
  scoreValue: { width: 40, color: "#111111" },
  scoreText: { color: "#3f3f46", lineHeight: 1.35, marginBottom: 4 },
  scoreAction: { color: "#111111", lineHeight: 1.35, marginTop: 2, marginBottom: 4 },
  scoreCard: { borderWidth: 1, borderColor: "#e4e4e7", padding: 8, marginBottom: 8 },
  scoreCardHeader: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 5 },
  scoreBadge: { backgroundColor: "#111111", color: "#ffbc00", paddingHorizontal: 6, paddingVertical: 3, fontSize: 9, fontWeight: 700 },
  comparisonCard: { borderWidth: 1, borderColor: "#e4e4e7", marginBottom: 8 },
  comparisonTitle: { backgroundColor: "#f4f4f5", paddingHorizontal: 8, paddingVertical: 6, fontWeight: 700 },
  comparisonRow: { flexDirection: "row" },
  comparisonColumn: { width: "50%", padding: 8 },
  comparisonColumnDivider: { borderLeftWidth: 1, borderLeftColor: "#e4e4e7" },
  comparisonLabel: { fontSize: 8, fontWeight: 700, color: "#71717a", textTransform: "uppercase", marginBottom: 4 },
  comparisonPhotoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 6 },
  comparisonPhotoCard: { width: "48%", borderWidth: 1, borderColor: "#e4e4e7", padding: 4 },
  comparisonPhoto: { height: 64, objectFit: "cover", marginBottom: 3 },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  photoCard: { width: "48%", borderWidth: 1, borderColor: "#e4e4e7", padding: 6, marginBottom: 8 },
  photo: { height: 120, objectFit: "cover", marginBottom: 5 },
  photoMeta: { fontSize: 8, color: "#52525b", lineHeight: 1.3 },
  emptyPhotoMeta: { marginTop: 4, fontSize: 8, color: "#52525b", lineHeight: 1.3 },
  nextServiceCard: { borderWidth: 1, borderColor: "#ffbc00", backgroundColor: "#fff8e1", padding: 10, marginTop: 8 },
  disclaimer: { marginTop: 18, padding: 10, backgroundColor: "#f4f4f5", color: "#52525b", lineHeight: 1.4 }
});

Font.registerHyphenationCallback((word) => [word]);

export function ConditionReportDocument({ visit, inspectionPhase = "COMBINED" }: { visit: ReportVisit; inspectionPhase?: ReportInspectionPhase }) {
  const scores = visit.conditionScores;
  const notes = scores.filter((score) => score.technicianNotes || score.recommendedAction);
  const aircraftImageSrc = reportImageSrc(visit.aircraft.aircraftImageUrl);
  const selectedPhotos = reportPhotos(visit);
  const reportPhaseTitle = inspectionPhase === "PRE_INSPECTION" ? "Pre-Inspection" : inspectionPhase === "POST_INSPECTION" ? "Post-Inspection" : "Aircraft Condition Maintenance";
  const preInspectionScores = scores.filter((score) => scoreInspectionPhase(score) === "PRE_INSPECTION");
  const postInspectionScores = scores.filter((score) => scoreInspectionPhase(score) === "POST_INSPECTION");

  return (
    <Document title={`JetGlow ${reportPhaseTitle} Condition Report`}>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.reportHeaderRow}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer Image has no alt prop; aircraft identity text is rendered beside it. */}
            {aircraftImageSrc ? <Image src={aircraftImageSrc} style={styles.aircraftImage} /> : null}
            <View style={styles.reportHeaderText}>
              <View style={styles.brandRow}>
                <Text style={styles.brand}>JetGlow</Text>
                <Text style={styles.status}>{formatStatus(visit.status)}</Text>
              </View>
              <Text style={styles.title}>JetGlow {reportPhaseTitle} Condition Report</Text>
              <Text style={styles.subtitle}>
                Aircraft condition summary and visible appearance findings for {visit.aircraft.tailNumber}
                {inspectionPhase === "PRE_INSPECTION" ? " before JetGlow service." : inspectionPhase === "POST_INSPECTION" ? " after JetGlow service." : " before and after JetGlow service."}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Aircraft and Service Details</Text>
          <View style={styles.summaryGrid}>
            <Summary label="Client" value={visit.client.companyName} />
            <Summary label="Tail number" value={visit.aircraft.tailNumber} />
            <Summary label="Aircraft" value={`${visit.aircraft.make} ${visit.aircraft.model}`} />
            <Summary label="Service date" value={formatDate(visit.date)} />
            <Summary label="Service location" value={visit.serviceLocation} />
            <Summary label="Next recommended service" value={formatDate(visit.nextRecommendedServiceDate)} />
          </View>
          <View style={{ marginTop: 10 }}>
            <Info label="Services performed" value={visit.serviceTypes.join(", ")} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Aircraft Condition Summary</Text>
          <Text>{visit.clientFacingSummary || "Condition summary was not entered for this visit."}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Visible Condition Findings</Text>
          {inspectionPhase === "COMBINED" ? (
            <CombinedInspectionComparison preScores={preInspectionScores} postScores={postInspectionScores} />
          ) : scores.length ? (
            scores.map((score) => <ScoreCard key={score.id} score={score} />)
          ) : (
            <Text style={styles.emptyPhotoMeta}>No scores documented for this section.</Text>
          )}
        </View>

        {inspectionPhase === "COMBINED" ? null : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Technician Notes</Text>
            {notes.length ? (
              notes.map((score) => (
                <Text key={score.id}>
                  - {score.category}: {[score.technicianNotes, score.recommendedAction ? `Recommended action: ${score.recommendedAction}` : null].filter(Boolean).join(" ")}
                </Text>
              ))
            ) : (
              <Text>No condition scoring notes were added.</Text>
            )}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recommended Next Service</Text>
          <View style={styles.nextServiceCard}>
            <Info label="Next recommended service date" value={formatDate(visit.nextRecommendedServiceDate)} />
            <Info label="Recommended service type" value={nextRecommendedServiceType(visit)} />
            <Text style={styles.scoreText}>
              JetGlow recommends using the post-inspection findings, aircraft usage, and appearance preservation goals to schedule the next service interval.
            </Text>
          </View>
        </View>

        {inspectionPhase === "COMBINED" ? null : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Selected Before / After / Concern Photos</Text>
            {selectedPhotos.length ? (
              <View style={styles.photoGrid}>
                {selectedPhotos.slice(0, 12).map((photo) => (
                  <View key={photo.id} style={styles.photoCard}>
                    {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer Image has no alt prop; caption text is rendered below. */}
                    {photo.imageSrc ? <Image src={photo.imageSrc} style={styles.photo} /> : null}
                    <Text style={{ fontWeight: 700 }}>{photo.stage} / {photo.category}</Text>
                    <Text style={styles.photoMeta}>{photo.caption || photo.storagePath}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text>No client-visible photos were selected for this report.</Text>
            )}
          </View>
        )}

        <Text style={styles.disclaimer}>{reportDisclaimer}</Text>
      </Page>
    </Document>
  );
}

function reportImageSrc(url?: string | null) {
  if (!url) return null;
  if (url.startsWith("data:image/")) return url;
  if (url.startsWith("/")) return `${process.cwd()}/public${url}`;
  return url;
}

function reportPhotos(visit: ReportVisit) {
  const scorePhotos = visit.conditionScores.flatMap((score) => score.photos);
  return [...scorePhotos, ...visit.photos]
    .filter((photo) => Boolean(photo.publicUrl))
    .map((photo) => ({ ...photo, imageSrc: reportImageSrc(photo.publicUrl) }))
    .filter((photo) => Boolean(photo.imageSrc));
}

function ScoreCard({ score }: { score: ReportVisit["conditionScores"][number] }) {
  return (
    <View style={styles.scoreCard} wrap={false}>
      <View style={styles.scoreCardHeader}>
        <Text style={{ fontWeight: 700 }}>{score.category}</Text>
        <Text style={styles.scoreBadge}>{score.notApplicable ? "N/A" : `${score.score}/10`}</Text>
      </View>
      {checklistItems(score.conditionChecklistItems).length ? (
        <Text style={styles.scoreText}>Observed: {checklistItems(score.conditionChecklistItems).join(", ")}</Text>
      ) : null}
      <Text style={styles.scoreText}>{score.technicianNotes || "No notes entered."}</Text>
      <Text style={styles.scoreAction}>Recommended action: {score.recommendedAction || "No specific action recommended."}</Text>
      {score.photos.length ? (
        <View style={[styles.photoGrid, { marginTop: 6 }]}>
          {score.photos.slice(0, 4).map((photo) => (
            <View key={photo.id} style={styles.photoCard}>
              {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer Image has no alt prop; caption text is rendered below. */}
              {reportImageSrc(photo.publicUrl) ? <Image src={reportImageSrc(photo.publicUrl)!} style={styles.photo} /> : null}
              <Text style={{ fontWeight: 700 }}>{photo.stage} / {photo.category}</Text>
              <Text style={styles.photoMeta}>{photo.caption || photo.storagePath}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyPhotoMeta}>No supporting photos uploaded for this category.</Text>
      )}
    </View>
  );
}

function CombinedInspectionComparison({
  preScores,
  postScores
}: {
  preScores: ReportVisit["conditionScores"];
  postScores: ReportVisit["conditionScores"];
}) {
  const preMap = new Map(preScores.map((score) => [score.category, score]));
  const postMap = new Map(postScores.map((score) => [score.category, score]));

  return (
    <View>
      <View style={styles.comparisonRow}>
        <Text style={[styles.comparisonLabel, { width: "50%" }]}>Pre-Inspection</Text>
        <Text style={[styles.comparisonLabel, { width: "50%", paddingLeft: 8 }]}>Post-Inspection</Text>
      </View>
      {conditionCategories.map((category) => (
        <View key={category} style={styles.comparisonCard} wrap={false}>
          <Text style={styles.comparisonTitle}>{category}</Text>
          <View style={styles.comparisonRow}>
            <InspectionComparisonCell score={preMap.get(category)} />
            <InspectionComparisonCell score={postMap.get(category)} withDivider />
          </View>
        </View>
      ))}
    </View>
  );
}

function InspectionComparisonCell({ score, withDivider = false }: { score?: ReportVisit["conditionScores"][number]; withDivider?: boolean }) {
  return (
    <View style={[styles.comparisonColumn, withDivider ? styles.comparisonColumnDivider : {}]}>
      <Text style={styles.scoreBadge}>{score ? (score.notApplicable ? "N/A" : `${score.score}/10`) : "Not scored"}</Text>
      {checklistItems(score?.conditionChecklistItems).length ? (
        <Text style={[styles.scoreText, { marginTop: 6 }]}>Observed: {checklistItems(score?.conditionChecklistItems).join(", ")}</Text>
      ) : null}
      <Text style={[styles.scoreText, { marginTop: 6 }]}>{score?.technicianNotes || "No notes entered."}</Text>
      <Text style={styles.scoreAction}>Recommended action: {score?.recommendedAction || "No specific action recommended."}</Text>
      {score?.photos?.length ? (
        <View style={styles.comparisonPhotoGrid}>
          {score.photos.slice(0, 2).map((photo) => {
            const imageSrc = reportImageSrc(photo.publicUrl);
            return (
              <View key={photo.id} style={styles.comparisonPhotoCard}>
                {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer Image has no alt prop; caption text is rendered below. */}
                {imageSrc ? <Image src={imageSrc} style={styles.comparisonPhoto} /> : null}
                <Text style={styles.photoMeta}>{photo.caption || photo.category}</Text>
              </View>
            );
          })}
          {score.photos.length > 2 ? <Text style={styles.emptyPhotoMeta}>+{score.photos.length - 2} more supporting photo{score.photos.length - 2 === 1 ? "" : "s"} in app.</Text> : null}
        </View>
      ) : (
        <Text style={styles.emptyPhotoMeta}>No supporting photos uploaded.</Text>
      )}
    </View>
  );
}

function scoreInspectionPhase(score: { inspectionPhase?: string | null }) {
  return score.inspectionPhase ?? "POST_INSPECTION";
}

function checklistItems(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

function nextRecommendedServiceType(visit: ReportVisit) {
  return visit.aircraft.recommendedServiceType || visit.recommendations[0]?.recommendedServiceType || visit.recommendations[0]?.title || "Not set";
}

function Summary({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value || "Not set"}</Text>
    </View>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value || "Not set"}</Text>
    </View>
  );
}
