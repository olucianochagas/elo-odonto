import { describe, expect, it } from "vitest";
import { formatCpf, isValidCpf, normalizeCpf } from "../domain/cpf";

describe("CPF utilities", () => {
  it("normalizes non-digit characters", () => {
    expect(normalizeCpf("529.982.247-25")).toBe("52998224725");
  });

  it("formats CPF progressively", () => {
    expect(formatCpf("52998224725")).toBe("529.982.247-25");
    expect(formatCpf("529982")).toBe("529.982");
  });

  it("validates real check digits", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("52998224725")).toBe(true);
  });

  it("rejects repeated digits and invalid check digits", () => {
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(isValidCpf("529.982.247-24")).toBe(false);
    expect(isValidCpf("12345")).toBe(false);
  });
});
