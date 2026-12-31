import type { Category } from "../types";
import { share } from "./format";

/**
 * What the split leaves over: positive is unassigned, negative is over,
 * null is a split that fits. Percents back-computed from pesos rarely sum
 * to exactly 100, so a gap under half a centavo counts as none.
 */
export function allocationGap(
  salary: number,
  totalPercent: number,
): { percent: number; amount: number } | null {
  const percent = 100 - totalPercent;
  const amount = share(salary, percent);
  const shown = salary > 0 ? amount : percent;
  return Math.abs(shown) < 0.005 ? null : { percent, amount };
}

/**
 * Locked categories keep their pesos, so their percent is worked out from
 * the salary instead. With no salary there is no percent to work out, and
 * the last one stands.
 */
export const applyFixed = (categories: Category[], salary: number): Category[] =>
  salary > 0
    ? categories.map((c) => (c.fixed == null ? c : { ...c, percent: (c.fixed * 100) / salary }))
    : categories;

/** Whether a category's breakdown is on show: it has items and they aren't hidden. */
export const showsBreakdown = (category: Category): boolean =>
  !!category.subs?.length && !category.subsHidden;
