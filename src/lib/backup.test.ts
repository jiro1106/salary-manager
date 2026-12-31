import { describe, expect, it } from "vitest";
import { parseBackup } from "./backup";

const category = { id: "food", name: "Food", icon: "Wallet", color: "#e6e6e6", percent: 100 };
const expense = {
  id: "a", title: "Lunch", amount: 100, categoryId: "food", categoryName: "Food", created_at: "2026-09-30T12:00:00Z",
};
const full = {
  salary: 1000,
  categories: [{ ...category, fixed: 1000, subs: [{ id: "gym", name: "Gym", percent: 10 }], subsHidden: true }],
  expenses: [expense],
  startedAt: "2026-09-30T12:00:00Z",
  pastPaydays: [{
    salary: 900, categories: [category], expenses: [expense],
    startedAt: "2026-09-15T12:00:00Z", endedAt: "2026-09-30T12:00:00Z",
  }],
  splitLayout: "table",
  savedSplits: [{ id: "s", name: "Mine", description: "", categories: [{ ...category, id: undefined }] }],
};
const parse = (value: unknown) => parseBackup(JSON.stringify(value));

describe("parseBackup", () => {
  it("returns every field of a full backup", () => {
    expect(parse(full)).toEqual(JSON.parse(JSON.stringify(full)));
  });

  it("accepts older data without the newer fields", () => {
    expect(parse({ salary: 1000, categories: [category] })).not.toBeNull();
    expect(parse({ ...full, startedAt: null })).not.toBeNull();
  });

  it.each([
    ["an empty file", ""],
    ["a truncated file", JSON.stringify(full).slice(0, -20)],
    ["other JSON", '{"name":"something else"}'],
    ["null", "null"],
  ])("rejects %s", (_, text) => {
    expect(parseBackup(text)).toBeNull();
  });

  it.each([
    ["a salary that isn't a number", { ...full, salary: "1000" }],
    ["a null category", { ...full, categories: [null] }],
    ["a color carrying other CSS", { ...full, categories: [{ ...category, color: "red), url(https://example.com/x" }] }],
    ["a breakdown item without a name", { ...full, categories: [{ ...category, subs: [{ id: "gym", percent: 10 }] }] }],
    ["an unreadable expense date", { ...full, expenses: [{ ...expense, created_at: "soon" }] }],
    ["a past payday without expenses", { ...full, pastPaydays: [{ ...full.pastPaydays[0], expenses: undefined }] }],
    ["a saved split without categories", { ...full, savedSplits: [{ id: "s", name: "Mine", description: "" }] }],
  ])("rejects %s", (_, value) => {
    expect(parse(value)).toBeNull();
  });
});
