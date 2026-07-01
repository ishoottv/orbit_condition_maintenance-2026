import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { replaceAircraftModelsFromCsv } from "../lib/aircraft-model-import";
import { conditionCategories } from "../lib/constants";

const prisma = new PrismaClient();

async function main() {
  const aircraftModelsCsv = readFileSync(join(process.cwd(), "prisma", "data", "controller_aircraft_clean_jetglow.csv"), "utf8");
  const aircraftModelCount = await replaceAircraftModelsFromCsv(prisma, aircraftModelsCsv);

  const admin = await prisma.user.upsert({
    where: { email: "admin@jetglow.example" },
    update: {},
    create: {
      name: "JetGlow Admin",
      email: "admin@jetglow.example",
      role: "ADMIN"
    }
  });

  const technician = await prisma.user.upsert({
    where: { email: "tech@jetglow.example" },
    update: {},
    create: {
      name: "Taylor Technician",
      email: "tech@jetglow.example",
      role: "TECHNICIAN"
    }
  });

  const client = await prisma.client.upsert({
    where: { id: "demo-client" },
    update: {},
    create: {
      id: "demo-client",
      companyName: "JetGlow Demo Flight Department",
      contactName: "Avery Collins",
      email: "avery@demo-flight.example",
      phone: "555-0100",
      billingAddress: "100 Hangar Row, Dallas, TX 75261",
      notes: "Demo account for Phase 1 testing."
    }
  });

  await prisma.user.upsert({
    where: { email: "client@demo-flight.example" },
    update: { clientId: client.id },
    create: {
      name: "Avery Collins",
      email: "client@demo-flight.example",
      role: "CLIENT_VIEWER",
      clientId: client.id
    }
  });

  await prisma.user.upsert({
    where: { email: "pending@jetglow.example" },
    update: {},
    create: {
      name: "Pending Google User",
      email: "pending@jetglow.example",
      role: "PENDING_APPROVAL"
    }
  });

  const g500 = await prisma.aircraft.upsert({
    where: { tailNumber: "N123JG" },
    update: {},
    create: {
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
      notes: "High utilization aircraft with frequent leading-edge contamination.",
      aircraftImagePath: "aircraft-profile-images/demo-g500/main.jpg",
      aircraftImageUploadedAt: new Date("2026-06-01"),
      jobberClientId: "jobber-client-demo-placeholder",
      clientId: client.id
    }
  });

  const phenom = await prisma.aircraft.upsert({
    where: { tailNumber: "N456JG" },
    update: {},
    create: {
      tailNumber: "N456JG",
      aircraftType: "Jet",
      manufacturer: "Embraer",
      make: "Embraer",
      model: "Phenom 300",
      year: 2019,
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
      notes: "Interior carpet tracking from charter turns.",
      aircraftImagePath: "aircraft-profile-images/demo-phenom/main.jpg",
      aircraftImageUploadedAt: new Date("2026-06-01"),
      jobberClientId: "jobber-client-demo-placeholder",
      clientId: client.id
    }
  });

  await prisma.recommendation.deleteMany({
    where: { aircraftId: { in: [g500.id, phenom.id] } }
  });
  await prisma.serviceVisit.deleteMany({
    where: { aircraftId: { in: [g500.id, phenom.id] } }
  });

  const completedVisit = await prisma.serviceVisit.create({
    data: {
      aircraftId: g500.id,
      clientId: client.id,
      date: new Date("2026-06-10"),
      serviceLocation: "KDAL Hangar 4",
      technicianId: technician.id,
      serviceTypes: ["ORBIT Visit", "Dry Wash", "Brightwork Polish", "Interior Wipedown"],
      serviceVisitType: "PROGRAM_VISIT",
      serviceCategory: "EXTERIOR_WASH",
      status: "COMPLETED",
      weatherEnvironmentNotes: "Indoor service. Warm, dry hangar conditions.",
      technicianNotes:
        "Leading edges carried moderate bug and carbon contamination from recent legs. Brightwork showed early oxidation near the exhaust-adjacent areas. Acrylic windows had light haze but polished clear.",
      clientFacingSummary:
        "N123JG completed an ORBIT condition visit. Exterior paint presented well after dry wash, brightwork improved visibly, and the cabin received leather cleaning touchpoints with a light interior wipedown.",
      internalNotes: "Monitor right wing leading edge and lower gear door residue at the next ORBIT visit.",
      nextRecommendedServiceDate: new Date("2026-07-10"),
      jobberJobId: "jobber-job-demo-placeholder",
      jobberQuoteId: "jobber-quote-demo-placeholder",
      jobberInvoiceId: "jobber-invoice-demo-placeholder"
    }
  });

  const inProgressVisit = await prisma.serviceVisit.create({
    data: {
      aircraftId: phenom.id,
      clientId: client.id,
      date: new Date("2026-06-29"),
      serviceLocation: "KADS Hangar B",
      technicianId: technician.id,
      serviceTypes: ["MAINTAIN Visit", "Interior Deep Clean", "Window Cleaning"],
      serviceVisitType: "PROGRAM_VISIT",
      serviceCategory: "FULL_INTERIOR_DETAIL",
      status: "IN_PROGRESS",
      weatherEnvironmentNotes: "Aircraft arrived from wet ramp. Cabin humidity elevated.",
      technicianNotes:
        "Initial walkaround complete. Acrylic window haze noted on cabin windows. Interior leather and carpet need documentation before extraction and conditioning.",
      clientFacingSummary: "MAINTAIN visit is in progress with interior deep clean and window cleaning underway.",
      nextRecommendedServiceDate: new Date("2026-07-29")
    }
  });

  const g500Scores: Record<string, { score: number; notes: string; action?: string }> = {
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

  await prisma.conditionScore.createMany({
    data: conditionCategories.map((category) => ({
      serviceVisitId: completedVisit.id,
      aircraftId: g500.id,
      category,
      score: g500Scores[category].score,
      technicianNotes: g500Scores[category].notes,
      recommendedAction: g500Scores[category].action ?? null,
      clientVisible: true
    }))
  });

  const [leadingEdgesScore, brightworkScore] = await Promise.all([
    prisma.conditionScore.findFirst({ where: { serviceVisitId: completedVisit.id, category: "Leading edges" } }),
    prisma.conditionScore.findFirst({ where: { serviceVisitId: completedVisit.id, category: "Brightwork" } })
  ]);

  await prisma.conditionScore.createMany({
    data: conditionCategories.map((category) => ({
      serviceVisitId: inProgressVisit.id,
      aircraftId: phenom.id,
      category,
      score: category.includes("Acrylic") || category === "Carpet" || category === "Leather" ? 6 : 8,
      technicianNotes:
        category === "Acrylic windows"
          ? "Initial inspection found noticeable acrylic window haze."
          : category === "Leather"
            ? "Leather cleaning and conditioning still in progress."
            : category === "Carpet"
              ? "Carpet extraction recommended after charter block."
              : "Initial inspection documented.",
      recommendedAction:
        category === "Acrylic windows"
          ? "Complete window cleaning and evaluate restoration need."
          : category === "Carpet"
            ? "Complete carpet extraction."
            : null,
      clientVisible: true
    }))
  });

  await prisma.photo.createMany({
    data: [
      {
        serviceVisitId: completedVisit.id,
        conditionScoreId: leadingEdgesScore?.id,
        aircraftId: g500.id,
        category: "Leading edges",
        stage: "BEFORE",
        caption: "Before service: leading edge contamination from recent flight activity.",
        clientVisible: true,
        storageBucket: "service-visit-photos",
        storagePath: "demo/n123jg/before-leading-edge.jpg",
        uploadedById: technician.id
      },
      {
        serviceVisitId: completedVisit.id,
        conditionScoreId: brightworkScore?.id,
        aircraftId: g500.id,
        category: "Brightwork",
        stage: "AFTER",
        caption: "After polish: brightwork oxidation improved.",
        clientVisible: true,
        storageBucket: "service-visit-photos",
        storagePath: "demo/n123jg/after-brightwork.jpg",
        uploadedById: technician.id
      },
      {
        serviceVisitId: completedVisit.id,
        aircraftId: g500.id,
        category: "Gear Wells",
        stage: "CONCERN",
        caption: "Gear well residue noted for follow-up cleaning.",
        clientVisible: false,
        storageBucket: "service-visit-photos",
        storagePath: "demo/n123jg/concern-gear-well.jpg",
        uploadedById: technician.id
      }
    ]
  });

  await prisma.recommendation.createMany({
    data: [
      {
        aircraftId: g500.id,
        serviceVisitId: completedVisit.id,
        title: "Schedule spray ceramic refresh",
        description: "Maintain coating slickness and improve release of bugs, carbon, and oil contamination on leading edges and lower panels.",
        priority: "MEDIUM",
        recommendedServiceType: "Spray Ceramic Refresh",
        dueDate: new Date("2026-07-10"),
        status: "OPEN",
        clientVisible: true
      },
      {
        aircraftId: g500.id,
        serviceVisitId: completedVisit.id,
        title: "Targeted brightwork polish",
        description: "Address early brightwork oxidation near exhaust-adjacent areas before it becomes more visible.",
        priority: "LOW",
        recommendedServiceType: "Brightwork Polish",
        dueDate: new Date("2026-08-10"),
        status: "OPEN",
        clientVisible: true
      },
      {
        aircraftId: phenom.id,
        title: "Carpet extraction after charter block",
        description: "Cabin carpet shows track-in patterns that should be extracted before the next owner trip.",
        priority: "HIGH",
        recommendedServiceType: "Carpet Extraction",
        dueDate: new Date("2026-07-05"),
        status: "OPEN",
        clientVisible: true
      },
      {
        aircraftId: phenom.id,
        serviceVisitId: inProgressVisit.id,
        title: "Evaluate acrylic window haze",
        description: "Cabin windows show haze that should be cleaned and evaluated for possible CLARITY restoration.",
        priority: "MEDIUM",
        recommendedServiceType: "CLARITY Service",
        dueDate: new Date("2026-07-12"),
        status: "OPEN",
        clientVisible: true
      }
    ]
  });

  await prisma.report.create({
    data: {
      id: `report-${completedVisit.id}`,
      serviceVisitId: completedVisit.id,
      title: "JetGlow Aircraft Condition Maintenance Report"
    }
  });

  console.log({ admin: admin.email, technician: technician.email, client: client.companyName, aircraftModelCount });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
