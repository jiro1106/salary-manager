import { describe, expect, it } from "vitest";
import type { Category } from "../types";
import { share } from "./format";
import { allocationGap, applyFixed } from "./allocation";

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

describe("applyFixed", () => {
  const rent: Category = { id: "rent", name: "Rent", icon: "Wallet", color: "#fff", percent: 35, fixed: 3500 };
  const food: Category = { ...rent, id: "food", percent: 20, fixed: undefined };

  it("holds a locked amount to the centavo at any salary, and leaves the rest alone", () => {
    for (const salary of [3000, 9999.99, 13333, 27001.37]) {
      const [r, f] = applyFixed([rent, food], salary);
      expect(share(salary, r.percent)).toBe(3500);
      expect(f.percent).toBe(20);
    }
  });
  it("keeps the last percent with no salary", () => {
    expect(applyFixed([rent], 0)[0].percent).toBe(35);
  });
});
