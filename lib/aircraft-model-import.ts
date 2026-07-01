import type { PrismaClient } from "@prisma/client";

export type AircraftModelCsvRow = {
  manufacturer: string;
  model: string;
  aircraftType: string;
  sourceUrl: string | null;
};

const allowedAircraftTypes = new Set(["Single Engine", "Twin Engine", "Turboprop", "Jet", "Helicopter"]);

export function parseAircraftModelCsv(csv: string): AircraftModelCsvRow[] {
  const rows = parseCsv(csv);
  const [header, ...records] = rows;
  if (!header) return [];

  const index = {
    manufacturer: header.indexOf("manufacturer"),
    model: header.indexOf("model"),
    aircraftType: header.indexOf("aircraft_type"),
    sourceUrl: header.indexOf("source_url")
  };

  if (index.manufacturer < 0 || index.model < 0 || index.aircraftType < 0 || index.sourceUrl < 0) {
    throw new Error("CSV must include manufacturer, model, aircraft_type, and source_url columns.");
  }

  const seen = new Set<string>();
  const output: AircraftModelCsvRow[] = [];

  for (const record of records) {
    const manufacturer = clean(record[index.manufacturer]);
    const model = clean(record[index.model]);
    const aircraftType = normalizeAircraftType(clean(record[index.aircraftType]));
    const sourceUrl = clean(record[index.sourceUrl]) || null;

    if (!manufacturer || !model || !aircraftType) continue;
    if (!allowedAircraftTypes.has(aircraftType)) continue;

    const key = `${aircraftType}\u0000${manufacturer}\u0000${model}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    output.push({ manufacturer, model, aircraftType, sourceUrl });
  }

  return output.sort((a, b) => a.aircraftType.localeCompare(b.aircraftType) || a.manufacturer.localeCompare(b.manufacturer) || a.model.localeCompare(b.model));
}

export async function replaceAircraftModelsFromCsv(prisma: PrismaClient, csv: string) {
  const rows = parseAircraftModelCsv(csv);
  await prisma.aircraftModel.deleteMany();
  if (rows.length) {
    await prisma.aircraftModel.createMany({
      data: rows.map((row) => ({
        manufacturer: row.manufacturer,
        model: row.model,
        aircraftType: row.aircraftType,
        sourceUrl: row.sourceUrl
      })),
      skipDuplicates: true
    });
  }
  return rows.length;
}

function normalizeAircraftType(value: string) {
  const normalized = value.toLowerCase().replaceAll("-", " ").replaceAll("_", " ").trim();
  if (normalized === "single engine" || normalized === "single-engine") return "Single Engine";
  if (normalized === "twin engine" || normalized === "twin-engine") return "Twin Engine";
  if (normalized === "turbo prop") return "Turboprop";
  if (normalized === "turboprop") return "Turboprop";
  if (normalized === "jet") return "Jet";
  if (normalized === "helicopter") return "Helicopter";
  return value;
}

function clean(value?: string) {
  return String(value ?? "").trim();
}

function parseCsv(csv: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let inQuotes = false;

  for (let index = 0; index < csv.length; index += 1) {
    const char = csv[index];
    const next = csv[index + 1];

    if (char === '"' && inQuotes && next === '"') {
      value += '"';
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(value);
      value = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(value);
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      value = "";
      continue;
    }

    value += char;
  }

  row.push(value);
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}
