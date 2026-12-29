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
