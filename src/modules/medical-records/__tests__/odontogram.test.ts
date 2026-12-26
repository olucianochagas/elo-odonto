import { describe, expect, it } from "vitest";
import {
  buildOdontogramState,
  DECIDUOUS_TEETH,
  getSurfaceLabelPtBr,
  isValidFdiTooth,
  PERMANENT_TEETH,
} from "../domain/odontogram";

describe("Odontogram FDI domain", () => {
  it("contains 32 permanent teeth and 20 deciduous teeth", () => {
    expect(PERMANENT_TEETH).toHaveLength(32);
    expect(DECIDUOUS_TEETH).toHaveLength(20);
  });

  it("validates FDI ranges per dentition", () => {
    expect(isValidFdiTooth(11, "permanent")).toBe(true);
    expect(isValidFdiTooth(48, "permanent")).toBe(true);
    expect(isValidFdiTooth(19, "permanent")).toBe(false);
    expect(isValidFdiTooth(55, "permanent")).toBe(false);

    expect(isValidFdiTooth(51, "deciduous")).toBe(true);
    expect(isValidFdiTooth(85, "deciduous")).toBe(true);
    expect(isValidFdiTooth(56, "deciduous")).toBe(false);
    expect(isValidFdiTooth(11, "deciduous")).toBe(false);
  });

  it("maps surface labels in pt-BR", () => {
    expect(getSurfaceLabelPtBr("M")).toBe("Mesial (M)");
    expect(getSurfaceLabelPtBr("O")).toBe("Oclusal (O)");
    expect(getSurfaceLabelPtBr("whole")).toBe("Dente inteiro");
  });

  it("aggregates the latest active entry per tooth and surface", () => {
    const state = buildOdontogramState([
      {
        id: "1",
        toothFdi: 16,
        dentition: "permanent",
        surface: "O",
        condition: "caries",
        status: "existing",
        notes: null,
        recordedAt: "2026-12-01T10:00:00Z",
      },
      {
        id: "2",
        toothFdi: 16,
        dentition: "permanent",
        surface: "O",
        condition: "restoration",
        status: "completed",
        notes: "Resina",
        recordedAt: "2026-12-10T10:00:00Z",
      },
      {
        id: "3",
        toothFdi: 16,
        dentition: "permanent",
        surface: "M",
        condition: "sealant",
        status: "completed",
        notes: null,
        recordedAt: "2026-12-05T10:00:00Z",
        supersededAt: "2026-12-06T10:00:00Z",
      },
    ]);

    expect(state[16]?.O?.condition).toBe("restoration");
    expect(state[16]?.M).toBeUndefined();
  });
});
