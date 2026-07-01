import { describe, expect, it } from "vitest";
import { parseAircraftModelCsv } from "@/lib/aircraft-model-import";

describe("aircraft model CSV import", () => {
  it("parses controller CSV rows into lookup records", () => {
    const rows = parseAircraftModelCsv(`manufacturer,model,aircraft_type,source_url
Gulfstream,G500,Jet,https://example.com/gulfstream
Embraer,Phenom 300,Jet,https://example.com/embraer
Robinson,R44,Helicopter,https://example.com/robinson
`);

    expect(rows).toEqual([
      { manufacturer: "Gulfstream", model: "G500", aircraftType: "Jet", sourceUrl: "https://example.com/gulfstream" },
      { manufacturer: "Embraer", model: "Phenom 300", aircraftType: "Jet", sourceUrl: "https://example.com/embraer" },
      { manufacturer: "Robinson", model: "R44", aircraftType: "Helicopter", sourceUrl: "https://example.com/robinson" }
    ].sort((a, b) => a.aircraftType.localeCompare(b.aircraftType) || a.manufacturer.localeCompare(b.manufacturer) || a.model.localeCompare(b.model)));
  });

  it("skips duplicate and unsupported aircraft type rows", () => {
    const rows = parseAircraftModelCsv(`manufacturer,model,aircraft_type,source_url
Cessna,172,Single Engine,https://example.com/172
Cessna,172,Single Engine,https://example.com/duplicate
Unknown,Thing,Spaceship,https://example.com/nope
`);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ manufacturer: "Cessna", model: "172", aircraftType: "Single Engine" });
  });

  it("requires the expected CSV headers", () => {
    expect(() => parseAircraftModelCsv("make,model,type,url\nA,B,C,D")).toThrow("CSV must include");
  });
});
