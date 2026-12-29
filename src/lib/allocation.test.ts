import { describe, expect, it } from "vitest";
import { allocationGap } from "./allocation";

describe("allocationGap", () => {
  it("is positive when money is unassigned", () => {
    expect(allocationGap(1000, 80)).toEqual({ percent: 20, amount: 200 });
  });
  it("is negative when over", () => {
    expect(allocationGap(1000, 120)).toEqual({ percent: -20, amount: -200 });
  });
  it("is null when the split fits, decimal rounding included", () => {
    expect(allocationGap(1000, 100)).toBeNull();
    expect(allocationGap(1000, 99.99999999)).toBeNull();
    expect(allocationGap(1000, 100.00000001)).toBeNull();
    expect(allocationGap(0, 99.99999999)).toBeNull();
  });
  it("still reports the percent with no salary", () => {
    expect(allocationGap(0, 80)).toEqual({ percent: 20, amount: 0 });
  });
  it("reports a real gap too small to show as a percent", () => {
    expect(allocationGap(100000, 99.99)?.amount).toBeCloseTo(10);
  });
});
