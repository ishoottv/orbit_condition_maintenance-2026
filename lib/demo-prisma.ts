import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { conditionCategories } from "@/lib/constants";
import { latestLocalDemoAircraftImageDataSync } from "@/lib/aircraft-image";
import { parseAircraftModelCsv } from "@/lib/aircraft-model-import";

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyRecord = Record<string, any>;

const now = new Date();
const client = {
  id: "demo-client",
  companyName: "JetGlow Demo Flight Department",
  contactName: "Avery Collins",
  email: "avery@demo-flight.example",
  phone: "555-0100",
  billingAddress: "100 Hangar Row, Dallas, TX 75261",
  notes: "Demo account for Phase 1 testing.",
  jobberClientId: "jobber-client-demo-placeholder",
  createdAt: now,
  updatedAt: now
};

const users = [
  { id: "demo-admin", name: "JetGlow Demo Admin", email: "admin@jetglow.example", role: "ADMIN", clientId: null, client: null, createdAt: now, updatedAt: now },
  { id: "demo-tech", name: "Taylor Technician", email: "tech@jetglow.example", role: "TECHNICIAN", clientId: null, client: null, createdAt: now, updatedAt: now },
  { id: "demo-viewer", name: "Avery Collins", email: "client@demo-flight.example", role: "CLIENT_VIEWER", clientId: client.id, client, createdAt: now, updatedAt: now },
  { id: "demo-pending", name: "Pending Google User", email: "pending@jetglow.example", role: "PENDING_APPROVAL", clientId: null, client: null, createdAt: now, updatedAt: now }
];

const g500Image = latestLocalDemoAircraftImageDataSync("demo-g500");
const phenomImage = latestLocalDemoAircraftImageDataSync("demo-phenom");
const g500DemoPhotoUrl = g500Image.aircraftImageUrl ?? null;
const aircraftModels = loadAircraftModels();
mergePersistedRows("aircraftModel", aircraftModels);

const aircraft = [
  {
    id: "demo-g500",
    clientId: client.id,
    tailNumber: "N123JG",
    aircraftType: "Jet",
    manufacturer: "Gulfstream",
    make: "Gulfstream",
    model: "G500",
    year: 2021,
    serialNumber: "JG-G500-001",
    baseAirport: "KDAL",
    hangarLocationNotes: "North executive hangar",
    programType: "ORBIT",
    clientRelationshipType: "PROGRAM_ENROLLED",
    usageProfile: "FLIGHT_DEPARTMENT",
    hangarStatus: "HANGARED",
    ceramicCoatingStatus: "Protected, refresh due next quarter",
    lastServiceDate: new Date("2026-06-10"),
    nextRecommendedServiceDate: new Date("2026-07-10"),
    recommendedServiceIntervalDays: 30,
    recommendedServiceType: "ORBIT Visit",
    recommendationOverride: false,
    notes: "High utilization aircraft with frequent leading-edge contamination.",
    aircraftImageUrl: g500Image.aircraftImageUrl ?? null,
    aircraftImagePath: g500Image.aircraftImagePath ?? null,
    aircraftImageUploadedAt: g500Image.aircraftImageUploadedAt ?? null,
    jobberClientId: "jobber-client-demo-placeholder",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "demo-phenom",
    clientId: client.id,
    tailNumber: "N456JG",
    aircraftType: "Jet",
    manufacturer: "Embraer",
    make: "Embraer",
    model: "Phenom 300",
    year: 2019,
    serialNumber: null,
    baseAirport: "KADS",
    hangarLocationNotes: "Shared hangar, west wall",
    programType: "MAINTAIN",
    clientRelationshipType: "PROGRAM_ENROLLED",
    usageProfile: "CHARTER",
    hangarStatus: "MIXED",
    ceramicCoatingStatus: "No coating on file",
    lastServiceDate: new Date("2026-05-24"),
    nextRecommendedServiceDate: new Date("2026-07-01"),
    recommendedServiceIntervalDays: 90,
    recommendedServiceType: "MAINTAIN Visit",
    recommendationOverride: false,
    notes: "Interior carpet tracking from charter turns.",
    aircraftImageUrl: phenomImage.aircraftImageUrl ?? null,
    aircraftImagePath: phenomImage.aircraftImagePath ?? null,
    aircraftImageUploadedAt: phenomImage.aircraftImageUploadedAt ?? null,
    jobberClientId: "jobber-client-demo-placeholder",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "aircraft-1782847666524",
    clientId: client.id,
    tailNumber: "N44327",
    aircraftType: "Jet",
    manufacturer: "Beechcraft",
    make: "Beechcraft",
    model: "Hawker 800XP",
    year: 2010,
    serialNumber: "123456789",
    baseAirport: "KOSH",
    hangarLocationNotes: null,
    programType: "NONE",
    clientRelationshipType: "ACTIVE_NON_PROGRAM",
    usageProfile: "STANDARD",
    hangarStatus: "HANGARED",
    ceramicCoatingStatus: "Yes",
    lastServiceDate: new Date("2026-01-27"),
    nextRecommendedServiceDate: new Date("2027-01-27"),
    recommendedServiceIntervalDays: 365,
    recommendedServiceType: "reset",
    recommendationOverride: false,
    notes: null,
    aircraftImageUrl: null,
    aircraftImagePath: null,
    aircraftImageUploadedAt: null,
    jobberClientId: "BASLER",
    createdAt: now,
    updatedAt: now
  }
];
mergePersistedRows("aircraft", aircraft);

const serviceVisits = [
  {
    id: "demo-completed-visit",
    aircraftId: "demo-g500",
    clientId: client.id,
    date: new Date("2026-06-10"),
    serviceLocation: "KDAL Hangar 4",
    technicianId: "demo-tech",
    serviceTypes: ["ORBIT Visit", "Dry Wash", "Brightwork Polish", "Interior Wipedown"],
    serviceVisitType: "PROGRAM_VISIT",
    serviceCategory: "EXTERIOR_WASH",
    status: "COMPLETED",
    scheduledStartTime: new Date("2026-06-10T09:00:00"),
    scheduledEndTime: new Date("2026-06-10T17:00:00"),
    scheduledConfirmationEmailStatus: "SENT",
    scheduledConfirmationEmailSentAt: new Date("2026-06-01T10:00:00"),
    actualStartedAt: new Date("2026-06-10T09:12:00"),
    weatherEnvironmentNotes: "Indoor service. Warm, dry hangar conditions.",
    technicianNotes: "Leading edges carried moderate bug and carbon contamination. Brightwork showed early oxidation near exhaust-adjacent areas. Acrylic windows had light haze but polished clear.",
    clientFacingSummary: "N123JG completed an ORBIT condition visit. Exterior paint presented well after dry wash, brightwork improved visibly, and the cabin received leather cleaning touchpoints with a light interior wipedown.",
    internalNotes: "Monitor right wing leading edge and lower gear door residue at the next ORBIT visit.",
    nextRecommendedServiceDate: new Date("2026-07-10"),
    jobberJobId: "jobber-job-demo-placeholder",
    jobberQuoteId: "jobber-quote-demo-placeholder",
    jobberInvoiceId: "jobber-invoice-demo-placeholder",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "demo-in-progress-visit",
    aircraftId: "demo-phenom",
    clientId: client.id,
    date: new Date("2026-06-29"),
    serviceLocation: "KADS Hangar B",
    technicianId: "demo-tech",
    serviceTypes: ["MAINTAIN Visit", "Interior Deep Clean", "Window Cleaning"],
    serviceVisitType: "PROGRAM_VISIT",
    serviceCategory: "FULL_INTERIOR_DETAIL",
    status: "IN_PROGRESS",
    scheduledStartTime: new Date("2026-06-29T09:00:00"),
    scheduledEndTime: new Date("2026-06-29T17:00:00"),
    scheduledConfirmationEmailStatus: "NOT_SENT",
    scheduledConfirmationEmailSentAt: null,
    actualStartedAt: new Date("2026-06-29T09:05:00"),
    weatherEnvironmentNotes: "Aircraft arrived from wet ramp. Cabin humidity elevated.",
    technicianNotes: "Initial walkaround complete. Acrylic window haze noted on cabin windows. Interior leather and carpet need documentation before extraction and conditioning.",
    clientFacingSummary: "MAINTAIN visit is in progress with interior deep clean and window cleaning underway.",
    internalNotes: null,
    nextRecommendedServiceDate: new Date("2026-07-29"),
    jobberJobId: null,
    jobberQuoteId: null,
    jobberInvoiceId: null,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "serviceVisit-1782847973268",
    aircraftId: "aircraft-1782847666524",
    clientId: client.id,
    date: new Date("2026-07-03"),
    serviceLocation: "KOSH",
    technicianId: "demo-tech",
    serviceTypes: ["Dry Wash", "Window Cleaning", "Brightwork Polish", "Ceramic Coating", "Gear Well Cleaning"],
    serviceVisitType: "INDIVIDUAL_SERVICE",
    serviceCategory: "EXTERIOR_WASH",
    status: "IN_PROGRESS",
    scheduledStartTime: new Date("2026-07-03T09:00:00"),
    scheduledEndTime: new Date("2026-07-03T17:00:00"),
    scheduledConfirmationEmailStatus: "NOT_SENT",
    approvalAlertEmailStatus: "NOT_SENT",
    approvalAlertError: "Service approval created, but email was not sent because email delivery is not configured.",
    approvedByUserId: "demo-viewer",
    approvedAt: new Date("2026-06-30T19:35:44.802Z"),
    actualStartedAt: new Date("2026-07-01T01:35:00.358Z"),
    weatherEnvironmentNotes: null,
    technicianNotes: null,
    clientFacingSummary: null,
    internalNotes: null,
    nextRecommendedServiceDate: null,
    jobberJobId: "2010",
    jobberQuoteId: "2010",
    jobberInvoiceId: "2010",
    createdAt: now,
    updatedAt: now
  }
];

const scoreNotes: Record<string, { score: number; notes: string; action?: string }> = {
  "Exterior paint": { score: 8, notes: "Paint gloss is strong after dry wash with minor ramp dust at lower panels.", action: "Maintain ORBIT cadence." },
  "Bugs/carbon/oil contamination": { score: 7, notes: "Moderate leading edge bug load and light carbon staining removed during wash.", action: "Use spray ceramic refresh to improve release." },
  "Leading edges": { score: 7, notes: "Right wing leading edge showed repeat contamination pattern.", action: "Recheck after next high-utilization trip." },
  Brightwork: { score: 6, notes: "Visible brightwork oxidation near exhaust-adjacent areas improved after polish.", action: "Schedule targeted brightwork polish." },
  "Acrylic windows": { score: 8, notes: "Light acrylic window haze corrected to clear presentation.", action: "Avoid dry wiping between services." },
  "Interior cabin": { score: 9, notes: "Cabin touch surfaces presented clean after wipedown." },
  Leather: { score: 8, notes: "Leather cleaning completed on armrests and high-touch seats.", action: "Condition leather at next MAINTAIN interval." },
  Carpet: { score: 8, notes: "Minor aisle tracking, no extraction required this visit." },
  "Lav/galley": { score: 9, notes: "Lav and galley touchpoints clean with no notable residue." },
  "Gear wells": { score: 6, notes: "Gear well residue visible on lower assemblies.", action: "Recommend gear well cleaning at the next maintenance appearance interval." },
  "De-ice boots": { score: 8, notes: "Boots presented uniform with light environmental residue." }
};

const conditionScores = [
  ...conditionCategories.map((category) => ({
    id: `score-g500-${slug(category)}`,
    serviceVisitId: "demo-completed-visit",
    aircraftId: "demo-g500",
    category,
    score: scoreNotes[category].score,
    technicianNotes: scoreNotes[category].notes,
    recommendedAction: scoreNotes[category].action ?? null,
    clientVisible: true,
    createdAt: now,
    updatedAt: now
  })),
  ...conditionCategories.map((category) => ({
    id: `score-phenom-${slug(category)}`,
    serviceVisitId: "demo-in-progress-visit",
    aircraftId: "demo-phenom",
    category,
    score: category.includes("Acrylic") || category === "Carpet" || category === "Leather" ? 6 : 8,
    technicianNotes: category === "Acrylic windows" ? "Initial inspection found noticeable acrylic window haze." : "Initial inspection documented.",
    recommendedAction: category === "Carpet" ? "Complete carpet extraction." : null,
    clientVisible: true,
    createdAt: now,
    updatedAt: now
  })),
  {
    id: "conditionScore-1782847973268-exterior-paint",
    serviceVisitId: "serviceVisit-1782847973268",
    aircraftId: "aircraft-1782847666524",
    category: "Exterior paint",
    score: 8,
    notApplicable: false,
    technicianNotes: null,
    recommendedAction: null,
    clientVisible: true,
    createdAt: now,
    updatedAt: now
  }
];

const photos = [
  { id: "photo-1", serviceVisitId: "demo-completed-visit", conditionScoreId: "score-g500-leading-edges", aircraftId: "demo-g500", category: "Leading edges", stage: "BEFORE", caption: "Before service: leading edge contamination from recent flight activity.", clientVisible: true, storageBucket: "service-visit-photos", storagePath: "demo/n123jg/before-leading-edge.jpg", publicUrl: g500DemoPhotoUrl, uploadedById: "demo-tech", createdAt: now, updatedAt: now },
  { id: "photo-2", serviceVisitId: "demo-completed-visit", conditionScoreId: "score-g500-brightwork", aircraftId: "demo-g500", category: "Brightwork", stage: "AFTER", caption: "After polish: brightwork oxidation improved.", clientVisible: true, storageBucket: "service-visit-photos", storagePath: "demo/n123jg/after-brightwork.jpg", publicUrl: g500DemoPhotoUrl, uploadedById: "demo-tech", createdAt: now, updatedAt: now },
  { id: "photo-3", serviceVisitId: "demo-completed-visit", aircraftId: "demo-g500", category: "Gear Wells", stage: "CONCERN", caption: "Gear well residue noted for follow-up cleaning.", clientVisible: false, storageBucket: "service-visit-photos", storagePath: "demo/n123jg/concern-gear-well.jpg", publicUrl: null, uploadedById: "demo-tech", createdAt: now, updatedAt: now }
];

const recommendations = [
  { id: "rec-1", aircraftId: "demo-g500", serviceVisitId: "demo-completed-visit", title: "Schedule spray ceramic refresh", description: "Maintain coating slickness and improve release of bugs, carbon, and oil contamination on leading edges and lower panels.", priority: "MEDIUM", recommendedServiceType: "Spray Ceramic Refresh", dueDate: new Date("2026-07-10"), status: "OPEN", clientVisible: true, createdAt: now, updatedAt: now },
  { id: "rec-2", aircraftId: "demo-g500", serviceVisitId: "demo-completed-visit", title: "Targeted brightwork polish", description: "Address early brightwork oxidation near exhaust-adjacent areas before it becomes more visible.", priority: "LOW", recommendedServiceType: "Brightwork Polish", dueDate: new Date("2026-08-10"), status: "OPEN", clientVisible: true, createdAt: now, updatedAt: now },
  { id: "rec-3", aircraftId: "demo-phenom", serviceVisitId: null, title: "Carpet extraction after charter block", description: "Cabin carpet shows track-in patterns that should be extracted before the next owner trip.", priority: "HIGH", recommendedServiceType: "Carpet Extraction", dueDate: new Date("2026-07-05"), status: "OPEN", clientVisible: true, createdAt: now, updatedAt: now },
  { id: "rec-4", aircraftId: "demo-phenom", serviceVisitId: "demo-in-progress-visit", title: "Evaluate acrylic window haze", description: "Cabin windows show haze that should be cleaned and evaluated for possible CLARITY restoration.", priority: "MEDIUM", recommendedServiceType: "CLARITY Service", dueDate: new Date("2026-07-12"), status: "OPEN", clientVisible: true, createdAt: now, updatedAt: now }
];

const reports = [{ id: "report-demo-completed-visit", serviceVisitId: "demo-completed-visit", title: "JetGlow Aircraft Condition Maintenance Report", storageBucket: null, storagePath: null, pdfUrl: null, generatedById: null, sentAt: null, createdAt: now, updatedAt: now }];

const calendarEvents = [
  {
    id: "calendar-demo-completed-visit",
    serviceVisitId: "demo-completed-visit",
    aircraftId: "demo-g500",
    clientId: client.id,
    title: "JetGlow Service Visit - N123JG",
    startTime: new Date("2026-06-10T09:00:00"),
    endTime: new Date("2026-06-10T17:00:00"),
    location: "KDAL Hangar 4",
    description: "Aircraft: N123JG - Gulfstream G500\nClient: JetGlow Demo Flight Department\nServices planned: ORBIT Visit, Dry Wash, Brightwork Polish, Interior Wipedown\nService location: KDAL Hangar 4\nTechnician/team: Taylor Technician",
    status: "COMPLETED",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "calendarEvent-1782847973270",
    serviceVisitId: "serviceVisit-1782847973268",
    aircraftId: "aircraft-1782847666524",
    clientId: client.id,
    title: "JetGlow Service Visit - N44327",
    startTime: new Date("2026-07-03T09:00:00"),
    endTime: new Date("2026-07-03T17:00:00"),
    location: "KOSH",
    description: "Aircraft: N44327 - Beechcraft Hawker 800XP\nClient: JetGlow Demo Flight Department\nServices planned: Dry Wash, Window Cleaning, Brightwork Polish, Ceramic Coating, Gear Well Cleaning\nService location: KOSH\nTechnician/team: Taylor Technician",
    status: "IN_PROGRESS",
    approvalStatus: "APPROVED",
    clientApprovalRequired: false,
    confirmedAt: new Date("2026-06-30T19:35:44.802Z"),
    clientApprovedAt: new Date("2026-06-30T19:35:44.802Z"),
    createdAt: now,
    updatedAt: now
  }
];

mergePersistedRows("serviceVisit", serviceVisits);
mergePersistedRows("conditionScore", conditionScores);
mergePersistedRows("photo", photos);
mergePersistedRows("recommendation", recommendations);
mergePersistedRows("report", reports);
mergePersistedRows("calendarEvent", calendarEvents);

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function persistedDemoPath(modelName: string) {
  return path.join(process.cwd(), "public", "demo-uploads", "demo-data", `${modelName}.json`);
}

function mergePersistedRows(modelName: string, table: AnyRecord[]) {
  const filePath = persistedDemoPath(modelName);
  if (!existsSync(filePath)) return;
  try {
    const rows = JSON.parse(readFileSync(filePath, "utf8"), reviveDates) as AnyRecord[];
    rows.forEach((row) => {
      const existingIndex = table.findIndex((item) => item.id === row.id);
      if (existingIndex >= 0) {
        table[existingIndex] = { ...table[existingIndex], ...row };
      } else {
        table.push(row);
      }
    });
  } catch {
    // Demo persistence is best-effort. The real app persists through Postgres.
  }
}

function persistDemoRows(modelName: string, table: AnyRecord[]) {
  if (!["aircraft", "serviceVisit", "conditionScore", "photo", "recommendation", "report", "calendarEvent", "aircraftModel"].includes(modelName)) return;
  if (process.env.VERCEL || process.env.NODE_ENV === "production") return;
  const generatedRows = table.filter(() => shouldPersistDemoRow(modelName));
  const filePath = persistedDemoPath(modelName);
  try {
    mkdirSync(path.dirname(filePath), { recursive: true });
    writeFileSync(filePath, JSON.stringify(generatedRows, null, 2));
  } catch {
    // Demo persistence is best-effort. Serverless deployments should use Postgres.
  }
}

function shouldPersistDemoRow(modelName: string) {
  if (modelName === "aircraft") return true;
  if (modelName === "serviceVisit") return true;
  if (modelName === "conditionScore") return true;
  if (modelName === "photo") return true;
  if (modelName === "recommendation") return true;
  if (modelName === "report") return true;
  if (modelName === "calendarEvent") return true;
  if (modelName === "aircraftModel") return true;
  return false;
}

function reviveDates(_key: string, value: unknown) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) return new Date(value);
  return value;
}

function conditionScorePhase(record: AnyRecord) {
  return record.inspectionPhase ?? "POST_INSPECTION";
}

function whereMatch(record: AnyRecord, where?: AnyRecord): boolean {
  if (!where) return true;
  return Object.entries(where).every(([key, value]) => {
    if (key === "serviceVisitId_category" && value && typeof value === "object") {
      const compound = value as AnyRecord;
      return record.serviceVisitId === compound.serviceVisitId && record.category === compound.category;
    }
    if (key === "serviceVisitId_inspectionPhase_category" && value && typeof value === "object") {
      const compound = value as AnyRecord;
      return record.serviceVisitId === compound.serviceVisitId && conditionScorePhase(record) === compound.inspectionPhase && record.category === compound.category;
    }
    if (key === "inspectionPhase") return conditionScorePhase(record) === value;
    if (value === null) return record[key] == null;
    if (value && typeof value === "object" && "in" in value) return value.in.includes(record[key]);
    if (value && typeof value === "object" && "not" in value) return value.not === null ? record[key] != null : record[key] !== value.not;
    if (value && typeof value === "object" && "equals" in value) return record[key] === value.equals;
    return record[key] === value;
  });
}

function orderRows<T extends AnyRecord>(rows: T[], orderBy?: AnyRecord | AnyRecord[]) {
  const order = Array.isArray(orderBy) ? orderBy[0] : orderBy;
  if (!order) return rows;
  const [[key, direction]] = Object.entries(order);
  return [...rows].sort((a, b) => {
    const av = a[key] instanceof Date ? a[key].getTime() : a[key];
    const bv = b[key] instanceof Date ? b[key].getTime() : b[key];
    return (av > bv ? 1 : av < bv ? -1 : 0) * (direction === "desc" ? -1 : 1);
  });
}

function attach(record: AnyRecord, include?: AnyRecord): AnyRecord {
  if (!record || !include) return record;
  const row = { ...record };
  if (include.client) row.client = clientsTable.find((item) => item.id === record.clientId) ?? client;
  if (include.aircraft && record.aircraftId) {
    const aircraftRecord = aircraft.find((item) => item.id === record.aircraftId);
    row.aircraft = aircraftRecord ? attach(aircraftRecord, typeof include.aircraft === "object" ? include.aircraft.include : undefined) : null;
  }
  if (include.technician) row.technician = users.find((item) => item.id === record.technicianId) ?? null;
  if (include.serviceVisit) {
    const serviceVisitRecord = serviceVisits.find((item) => item.id === record.serviceVisitId);
    row.serviceVisit = serviceVisitRecord ? attach(serviceVisitRecord, typeof include.serviceVisit === "object" ? include.serviceVisit.include : undefined) : null;
  }
  if (include.aircraft && record.companyName) {
    const aircraftInclude = typeof include.aircraft === "object" ? include.aircraft.include : undefined;
    row.aircraft = aircraft.filter((item) => item.clientId === record.id).map((item) => attach(item, aircraftInclude));
  }
  if (include.serviceVisits) {
    let visitRows = serviceVisits
      .filter((item) => item.clientId === record.id || item.aircraftId === record.id)
      .filter((item) => whereMatch(item, include.serviceVisits.where));
    visitRows = orderRows(visitRows, include.serviceVisits.orderBy);
    row.serviceVisits = visitRows.map((item) => attach(item, include.serviceVisits.include));
  }
  if (include.conditionScores) {
    const scoreInclude = typeof include.conditionScores === "object" ? include.conditionScores.include : undefined;
    row.conditionScores = conditionScores
      .filter((item) => item.serviceVisitId === record.id || item.aircraftId === record.id)
      .filter((item) => whereMatch(item, include.conditionScores.where))
      .map((item) => attach(item, scoreInclude));
  }
  if (include.photos) {
    row.photos = photos
      .filter((item) => item.serviceVisitId === record.id || item.aircraftId === record.id || item.conditionScoreId === record.id)
      .filter((item) => whereMatch(item, include.photos.where));
  }
  if (include.recommendations) row.recommendations = recommendations.filter((item) => item.serviceVisitId === record.id || item.aircraftId === record.id).filter((item) => whereMatch(item, include.recommendations.where));
  if (include.reports) row.reports = reports.filter((item) => item.serviceVisitId === record.id);
  if (include.calendarEvent) row.calendarEvent = calendarEvents.find((item) => item.serviceVisitId === record.id) ?? null;
  if (include.users) row.users = users.filter((item) => item.clientId === record.id);
  return row;
}

const clientsTable = [client];
const tables: Record<string, AnyRecord[]> = { user: users, client: clientsTable, aircraft, aircraftModel: aircraftModels, serviceVisit: serviceVisits, conditionScore: conditionScores, photo: photos, recommendation: recommendations, report: reports, calendarEvent: calendarEvents };

function model(name: string) {
  const table = tables[name];
  return {
    count: async (args?: AnyRecord) => table.filter((row) => whereMatch(row, args?.where)).length,
    findMany: async (args?: AnyRecord) => {
      let rows = table.filter((row) => whereMatch(row, args?.where)).map((row) => attach(row, args?.include));
      rows = orderRows(rows, args?.orderBy);
      return typeof args?.take === "number" ? rows.slice(0, args.take) : rows;
    },
    findUnique: async (args: AnyRecord) => {
      const where = args.where ?? {};
      const row = table.find((item) => whereMatch(item, where));
      return row ? attach(row, args.include) : null;
    },
    findUniqueOrThrow: async (args: AnyRecord) => {
      const row = await (model(name) as AnyRecord).findUnique(args);
      if (!row) throw new Error(`Demo ${name} not found`);
      return row;
    },
    create: async (args: AnyRecord) => {
      const row = { id: `${name}-${Date.now()}`, createdAt: new Date(), updatedAt: new Date(), ...args.data };
      table.push(row);
      persistDemoRows(name, table);
      return attach(row, args.include);
    },
    createMany: async (args: AnyRecord) => {
      args.data.forEach((data: AnyRecord) => table.push({ id: `${name}-${table.length + 1}`, createdAt: new Date(), updatedAt: new Date(), ...data }));
      persistDemoRows(name, table);
      return { count: args.data.length };
    },
    update: async (args: AnyRecord) => {
      const row = table.find((item) => whereMatch(item, args.where));
      if (!row) throw new Error(`Demo ${name} not found`);
      Object.assign(row, args.data, { updatedAt: new Date() });
      persistDemoRows(name, table);
      return row;
    },
    upsert: async (args: AnyRecord) => {
      const existing = table.find((item) => whereMatch(item, args.where));
      if (existing) {
        const updated = Object.assign(existing, args.update, { updatedAt: new Date() });
        persistDemoRows(name, table);
        return updated;
      }
      const row = { id: args.create?.id ?? `${name}-${Date.now()}`, createdAt: new Date(), updatedAt: new Date(), ...args.create };
      table.push(row);
      persistDemoRows(name, table);
      return row;
    },
    deleteMany: async (args?: AnyRecord) => {
      const keep = table.filter((row) => !whereMatch(row, args?.where));
      const count = table.length - keep.length;
      table.splice(0, table.length, ...keep);
      persistDemoRows(name, table);
      return { count };
    },
    delete: async (args: AnyRecord) => {
      const index = table.findIndex((item) => whereMatch(item, args.where));
      if (index < 0) throw new Error(`Demo ${name} not found`);
      const [deleted] = table.splice(index, 1);
      persistDemoRows(name, table);
      return deleted;
    }
  };
}

export const demoPrisma = {
  user: model("user"),
  client: model("client"),
  aircraft: model("aircraft"),
  aircraftModel: model("aircraftModel"),
  serviceVisit: model("serviceVisit"),
  conditionScore: model("conditionScore"),
  photo: model("photo"),
  recommendation: model("recommendation"),
  report: model("report"),
  calendarEvent: model("calendarEvent"),
  $disconnect: async () => undefined
};

function loadAircraftModels() {
  try {
    const csv = readFileSync(path.join(process.cwd(), "prisma", "data", "controller_aircraft_clean_jetglow.csv"), "utf8");
    return parseAircraftModelCsv(csv).map((row, index) => ({
      id: `aircraft-model-${index + 1}`,
      manufacturer: row.manufacturer,
      model: row.model,
      aircraftType: row.aircraftType,
      sourceUrl: row.sourceUrl,
      createdAt: now,
      updatedAt: now
    }));
  } catch {
    return [];
  }
}
