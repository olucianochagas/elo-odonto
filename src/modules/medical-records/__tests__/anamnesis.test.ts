import { describe, expect, it } from "vitest";
import {
  extractClinicalAlerts,
  parseCommaSeparatedList,
} from "../domain/anamnesis";

describe("Anamnesis domain", () => {
  it("parses comma, semicolon, and newline separated values", () => {
    expect(parseCommaSeparatedList("Penicilina, Dipirona; Látex\nIodo")).toEqual([
      "Penicilina",
      "Dipirona",
      "Látex",
      "Iodo",
    ]);
  });

  it("extracts critical alerts including high-risk medications and flags", () => {
    const alerts = extractClinicalAlerts({
      allergies: ["Penicilina"],
      comorbidities: ["Hipertensão"],
      medications: ["Varfarina 5mg", "Vitamina D"],
      anesthesiaReaction: true,
      bleedingDisorder: false,
      pregnantOrLactating: true,
    });

    expect(alerts).toContain("Alergia: Penicilina");
    expect(alerts).toContain("Comorbidade: Hipertensão");
    expect(alerts).toContain("Medicação de atenção: Varfarina 5mg");
    expect(alerts).toContain("Reação prévia à anestesia local");
    expect(alerts).toContain("Gestante ou lactante");
    expect(alerts.some((a) => a.includes("Vitamina D"))).toBe(false);
  });
});
