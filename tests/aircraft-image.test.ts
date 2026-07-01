import { describe, expect, it } from "vitest";
import { aircraftImageAccept } from "@/lib/aircraft-image-config";
import { isAllowedAircraftImageFile, safeAircraftImageFileName } from "@/lib/aircraft-image";

describe("aircraft image uploads", () => {
  it("accepts common aircraft photo formats", () => {
    expect(aircraftImageAccept).toContain(".jpg");
    expect(aircraftImageAccept).toContain(".png");
    expect(aircraftImageAccept).toContain(".webp");
    expect(aircraftImageAccept).toContain(".heic");
    expect(aircraftImageAccept).toContain(".heif");
  });

  it("allows image files and rejects non-images", () => {
    expect(isAllowedAircraftImageFile(new File(["x"], "n123jg.JPG", { type: "" }))).toBe(true);
    expect(isAllowedAircraftImageFile(new File(["x"], "n123jg.heic", { type: "" }))).toBe(true);
    expect(isAllowedAircraftImageFile(new File(["x"], "n123jg.pdf", { type: "application/pdf" }))).toBe(false);
  });

  it("sanitizes uploaded aircraft image names", () => {
    expect(safeAircraftImageFileName("N123JG Main Photo.JPG")).toBe("n123jg-main-photo.jpg");
    expect(safeAircraftImageFileName("")).toBe("aircraft-image.jpg");
  });
});
