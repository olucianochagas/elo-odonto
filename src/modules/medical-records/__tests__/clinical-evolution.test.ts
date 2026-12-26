import { describe, expect, it } from "vitest";
import {
  canAddAddendum,
  canEditEvolution,
  canFinalizeEvolution,
  parseToothReferences,
} from "../domain/clinical-evolution";

describe("Clinical evolution immutability domain", () => {
  it("allows editing only drafts and addenda only on finalized records", () => {
    expect(canEditEvolution("draft")).toBe(true);
    expect(canEditEvolution("finalized")).toBe(false);
    expect(canAddAddendum("draft")).toBe(false);
    expect(canAddAddendum("finalized")).toBe(true);
  });

  it("requires CRO/UF to finalize a clinical evolution", () => {
    expect(canFinalizeEvolution("draft", null).allowed).toBe(false);
    expect(canFinalizeEvolution("draft", "  ").allowed).toBe(false);
    expect(canFinalizeEvolution("draft", "CRO-SP 12345").allowed).toBe(true);
    expect(canFinalizeEvolution("finalized", "CRO-SP 12345").allowed).toBe(
      false,
    );
  });

  it("parses valid FDI tooth reference strings", () => {
    expect(parseToothReferences("16, 26; 36 16 999")).toEqual([16, 26, 36]);
  });
});
