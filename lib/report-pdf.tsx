import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { reportDisclaimer } from "@/lib/constants";
import { formatDate, formatStatus } from "@/lib/utils";
import { getReportVisit } from "@/lib/report-data";

type ReportVisit = NonNullable<Awaited<ReturnType<typeof getReportVisit>>>;

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#111111", fontFamily: "Helvetica" },
  header: { borderBottomWidth: 3, borderBottomColor: "#ffbc00", paddingBottom: 16, marginBottom: 4 },
  reportHeaderRow: { flexDirection: "row", gap: 14, alignItems: "center" },
  aircraftImage: { width: 118, height: 74, objectFit: "cover" },
  reportHeaderText: { flex: 1 },
  brandRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { fontSize: 13, color: "#ffbc00", fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" },
  status: { backgroundColor: "#111111", color: "#ffbc00", paddingHorizontal: 8, paddingVertical: 4, fontSize: 9, fontWeight: 700 },
  title: { marginTop: 10, fontSize: 23, fontWeight: 700 },
  subtitle: { marginTop: 6, fontSize: 10, color: "#52525b", lineHeight: 1.4 },
  section: { marginTop: 18, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#e4e4e7" },
  sectionTitle: { fontSize: 13, fontWeight: 700, marginBottom: 8 },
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
  scoreText: { flex: 1, color: "#3f3f46" },
  scoreCard: { borderWidth: 1, borderColor: "#e4e4e7", padding: 8, marginBottom: 8 },
  scoreCardHeader: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 5 },
  scoreBadge: { backgroundColor: "#111111", color: "#ffbc00", paddingHorizontal: 6, paddingVertical: 3, fontSize: 9, fontWeight: 700 },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  photoCard: { width: "48%", borderWidth: 1, borderColor: "#e4e4e7", padding: 6, marginBottom: 8 },
  photo: { height: 120, objectFit: "cover", marginBottom: 5 },
  photoMeta: { fontSize: 8, color: "#52525b" },
  disclaimer: { marginTop: 18, padding: 10, backgroundColor: "#f4f4f5", color: "#52525b", lineHeight: 1.4 }
});

export function ConditionReportDocument({ visit }: { visit: ReportVisit }) {
  const scores = visit.conditionScores;
  const notes = scores.filter((score) => score.technicianNotes || score.recommendedAction);
  const aircraftImageSrc = reportImageSrc(visit.aircraft.aircraftImageUrl);

  return (
    <Document title="JetGlow Aircraft Condition Maintenance Report">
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
              <Text style={styles.title}>JetGlow Aircraft Condition Maintenance Report</Text>
              <Text style={styles.subtitle}>
                Aircraft condition summary and visible appearance findings for {visit.aircraft.tailNumber} after JetGlow service.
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
          {scores.map((score) => (
            <View key={score.id} style={styles.scoreCard}>
              <View style={styles.scoreCardHeader}>
                <Text style={{ fontWeight: 700 }}>{score.category}</Text>
                <Text style={styles.scoreBadge}>{score.notApplicable ? "N/A" : `${score.score}/10`}</Text>
              </View>
              <Text style={styles.scoreText}>{score.technicianNotes || "No notes entered."}</Text>
              <Text style={styles.scoreText}>Recommended action: {score.recommendedAction || "No specific action recommended."}</Text>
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
                <Text style={styles.photoMeta}>No supporting photos uploaded for this category.</Text>
              )}
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Client-Visible Technician Notes</Text>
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recommended Appearance and Preservation Care</Text>
          {visit.recommendations.length ? (
            visit.recommendations.map((rec) => (
              <View key={rec.id} style={{ marginBottom: 6 }}>
                <Text style={{ fontWeight: 700 }}>{rec.title} [{rec.priority}]</Text>
                <Text>{rec.description}</Text>
                <Text>Recommended appearance care: {rec.recommendedServiceType || "Not specified"} - Due {formatDate(rec.dueDate)}</Text>
              </View>
            ))
          ) : (
            <Text>No client-visible recommendations were added.</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Selected Before / After / Concern Photos</Text>
          {visit.photos.length ? (
            <View style={styles.photoGrid}>
              {visit.photos.slice(0, 8).map((photo) => (
                <View key={photo.id} style={styles.photoCard}>
                  {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer Image has no alt prop; caption text is rendered below. */}
                  {reportImageSrc(photo.publicUrl) ? <Image src={reportImageSrc(photo.publicUrl)!} style={styles.photo} /> : null}
                  <Text style={{ fontWeight: 700 }}>{photo.stage} / {photo.category}</Text>
                  <Text style={styles.photoMeta}>{photo.caption || photo.storagePath}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text>No client-visible photos were selected for this report.</Text>
          )}
        </View>

        <Text style={styles.disclaimer}>{reportDisclaimer}</Text>
      </Page>
    </Document>
  );
}

function reportImageSrc(url?: string | null) {
  if (!url) return null;
  if (url.startsWith("/")) return `${process.cwd()}/public${url}`;
  return url;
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
