import { describe, it, expect } from "vitest";
import { estimateUpvc, estimateAluminium } from "@/lib/site";

describe("uPVC estimate", () => {
  it("charges ₹290 per sq ft", () => {
    expect(estimateUpvc(4, 5, 1)).toBe(5800);
  });
  it("multiplies by quantity", () => {
    expect(estimateUpvc(4, 5, 3)).toBe(17400);
  });
  it("returns 0 for invalid sizes", () => {
    expect(estimateUpvc(0, 5, 1)).toBe(0);
  });
});

describe("aluminium estimate", () => {
  it("charges ₹270 per sq ft", () => {
    expect(estimateAluminium(4, 5, 1)).toBe(5400);
  });
  it("multiplies by quantity", () => {
    expect(estimateAluminium(4, 5, 3)).toBe(16200);
  });
  it("returns 0 for invalid sizes", () => {
    expect(estimateAluminium(0, 5, 1)).toBe(0);
  });
});
