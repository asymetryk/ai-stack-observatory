import { describe, expect, it } from "vitest";
import { kpis } from "@ai-stack-observatory/core";

describe("web kpi contract", () => {
  it("exposes dashboard metrics", () => {
    const k = kpis();
    expect(k.monthlySpendUsd).toBeGreaterThan(300);
    expect(k.watchList).toBeGreaterThan(0);
    expect(k.activeTechnologies).toBeGreaterThan(10);
  });
});
