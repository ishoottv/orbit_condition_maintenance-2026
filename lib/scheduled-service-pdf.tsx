import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { scheduledServiceNotice } from "@/lib/constants";
import { formatDate, formatStatus } from "@/lib/utils";

type ScheduledVisit = {
  date: Date;
  scheduledStartTime?: Date | null;
  scheduledEndTime?: Date | null;
  serviceLocation: string;
  serviceTypes: string[];
  clientFacingSummary?: string | null;
  status: string;
  approvedAt?: Date | null;
  technician?: { name: string } | null;
  aircraft: { tailNumber: string; make: string; model: string; aircraftImageUrl?: string | null };
  client: { companyName: string; contactName: string; email: string; phone?: string | null };
};

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#111111", fontFamily: "Helvetica" },
  header: { borderBottomWidth: 3, borderBottomColor: "#ffbc00", paddingBottom: 16, marginBottom: 16 },
  headerRow: { flexDirection: "row", gap: 14, alignItems: "center" },
  aircraftImage: { width: 118, height: 74, objectFit: "cover" },
  headerText: { flex: 1 },
  brand: { fontSize: 13, color: "#ffbc00", fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" },
  title: { marginTop: 10, fontSize: 23, fontWeight: 700 },
  subtitle: { marginTop: 6, fontSize: 10, color: "#52525b", lineHeight: 1.4 },
  section: { marginTop: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#e4e4e7" },
  sectionTitle: { fontSize: 13, fontWeight: 700, marginBottom: 8 },
  summaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  summaryCard: { width: "48%", borderWidth: 1, borderColor: "#e4e4e7", padding: 8 },
  summaryLabel: { color: "#71717a", fontSize: 8, fontWeight: 700, textTransform: "uppercase" },
  summaryValue: { marginTop: 3, fontSize: 10, fontWeight: 700 },
  notice: { marginTop: 18, padding: 10, backgroundColor: "#f4f4f5", color: "#52525b", lineHeight: 1.4 }
});

export function ScheduledServiceConfirmationDocument({ visit }: { visit: ScheduledVisit }) {
  const isApproved = visit.status === "SCHEDULED" || visit.status === "IN_PROGRESS" || visit.status === "COMPLETED" || visit.status === "REPORT_SENT";
  const title = isApproved ? "JetGlow Scheduled Service Confirmation" : "JetGlow Proposed Service Confirmation";
  return (
    <Document title={title}>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer Image has no alt prop; aircraft identity text is rendered beside it. */}
            {visit.aircraft.aircraftImageUrl ? <Image src={visit.aircraft.aircraftImageUrl} style={styles.aircraftImage} /> : null}
            <View style={styles.headerText}>
              <Text style={styles.brand}>JetGlow</Text>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.subtitle}>
                {isApproved ? "Approved scheduled" : "Proposed"} appearance and preservation service confirmation for {visit.aircraft.tailNumber}.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Scheduled Service Details</Text>
          <View style={styles.summaryGrid}>
            <Summary label="Client" value={visit.client.companyName} />
            <Summary label="Aircraft" value={`${visit.aircraft.tailNumber} - ${visit.aircraft.make} ${visit.aircraft.model}`} />
            <Summary label="Service date" value={formatDate(visit.date)} />
            <Summary label="Scheduled start" value={formatTime(visit.scheduledStartTime)} />
            <Summary label="Estimated end" value={formatTime(visit.scheduledEndTime)} />
            <Summary label="Service location" value={visit.serviceLocation} />
            <Summary label="Assigned team" value={visit.technician?.name || "To be assigned"} />
            <Summary label="Client contact" value={`${visit.client.contactName} - ${visit.client.email}`} />
            <Summary label="Approval status" value={isApproved ? "Approved / Scheduled" : formatStatus(visit.status)} />
            <Summary label="Approved at" value={visit.approvedAt ? `${formatDate(visit.approvedAt)} ${formatTime(visit.approvedAt)}` : "Pending client approval"} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Services Planned</Text>
          <Text>{visit.serviceTypes.length ? visit.serviceTypes.join(", ") : "Services are pending final assignment."}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Client-Facing Notes</Text>
          <Text>{visit.clientFacingSummary || "JetGlow will coordinate final service access and aircraft availability with the client."}</Text>
        </View>

        <Text style={styles.notice}>{scheduledServiceNotice}</Text>
      </Page>
    </Document>
  );
}

function Summary({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value || "Not set"}</Text>
    </View>
  );
}

function formatTime(value?: Date | null) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}
