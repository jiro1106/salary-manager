import type { Config } from "../types";

type Fields = Record<string, unknown>;

const isObject = (v: unknown): v is Fields => typeof v === "object" && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): boolean => typeof v === "number" && Number.isFinite(v);
const isDate = (v: unknown): boolean => typeof v === "string" && !Number.isNaN(Date.parse(v));
const hasStrings = (v: Fields, ...keys: string[]): boolean => keys.every((k) => typeof v[k] === "string");
const isListOf = (v: unknown, test: (item: unknown) => boolean): boolean => Array.isArray(v) && v.every(test);
/** Fields added after the first release are missing from older data. */
const optional = (v: unknown, test: (value: unknown) => boolean): boolean => v == null || test(v);

// Hex only: the color goes into a CSS gradient, where other text could load a URL.
const isColor = (v: unknown): boolean => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

const isSub = (v: unknown): boolean =>
  isObject(v) && hasStrings(v, "id", "name") && Number.isFinite(Number(v.percent));

// A template's categories have no id, so the id is checked separately.
// Percent is coerced everywhere it is read, so a blank one is allowed here.
const isCategoryDef = (v: unknown): boolean =>
  isObject(v) &&
  hasStrings(v, "name", "icon") &&
  isColor(v.color) &&
  Number.isFinite(Number(v.percent)) &&
  optional(v.fixed, isNumber) &&
  optional(v.subs, (list) => isListOf(list, isSub)) &&
  optional(v.subsHidden, (hidden) => typeof hidden === "boolean");

const isCategory = (v: unknown): boolean => isObject(v) && hasStrings(v, "id") && isCategoryDef(v);

const isExpense = (v: unknown): boolean =>
  isObject(v) &&
  hasStrings(v, "id", "title", "categoryId", "categoryName") &&
  isNumber(v.amount) &&
  isDate(v.created_at);

const isPayday = (v: unknown): boolean =>
  isObject(v) &&
  isNumber(v.salary) &&
  isListOf(v.categories, isCategory) &&
  isListOf(v.expenses, isExpense) &&
  isDate(v.startedAt) &&
  isDate(v.endedAt);

const isSplit = (v: unknown): boolean =>
  isObject(v) && hasStrings(v, "id", "name", "description") && isListOf(v.categories, isCategoryDef);

const isConfig = (v: unknown): boolean =>
  isObject(v) &&
  isNumber(v.salary) &&
  isListOf(v.categories, isCategory) &&
  optional(v.expenses, (list) => isListOf(list, isExpense)) &&
  optional(v.startedAt, isDate) &&
  optional(v.pastPaydays, (list) => isListOf(list, isPayday)) &&
  optional(v.splitLayout, (layout) => layout === "cards" || layout === "table") &&
  optional(v.savedSplits, (list) => isListOf(list, isSplit));

/**
 * The backup's data, or null when the file is damaged or isn't a Nala
 * backup. Checked in full: a restored value the app can't render would be
 * saved, and then crash it again on every load.
 */
export function parseBackup(text: string): Config | null {
  try {
    const data: unknown = JSON.parse(text);
    return isConfig(data) ? (data as Config) : null;
  } catch {
    return null;
  }
}

/** Downloads the data as nala-backup-YYYY-MM-DD.json, dated in local time. */
export function downloadBackup(config: Config) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(config, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `nala-backup-${new Date().toLocaleDateString("sv-SE")}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  // Not at once: Safari can still be reading the URL after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
