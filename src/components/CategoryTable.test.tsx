// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import App from "../App";
import type { Category, Config } from "../types";

const KEY = "salary-manager:config";
const categories: Category[] = [
  { id: "food", name: "Food", icon: "ShoppingBag", color: "#e6e6e6", percent: 50 },
  { id: "travel", name: "Travel", icon: "Wallet", color: "#a5e34d", percent: 30 },
];

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  });
  vi.stubGlobal("matchMedia", () => ({ matches: true, addListener() {}, removeListener() {} }));
  vi.stubGlobal("crypto", { randomUUID: () => "new-expense" });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const saved = (): Config => JSON.parse(localStorage.getItem(KEY)!);
const openSplit = (config: Partial<Config> = {}) => {
  localStorage.setItem(KEY, JSON.stringify({ salary: 1000, categories, expenses: [], ...config }));
  render(<App />);
  fireEvent.click(screen.getByRole("tab", { name: "Split" }));
};
const openTable = (config: Partial<Config> = {}) => openSplit({ splitLayout: "table", ...config });
const table = () => screen.getByRole("table", { name: "Categories" });
const field = (name: string) => within(table()).getByRole("textbox", { name }) as HTMLInputElement;
// The name cell also holds the narrow-screen balance, so match its start.
const row = (name: string) => within(table()).getByRole("rowheader", { name: new RegExp(`^${name}`) }).closest("tr")!;

describe("table view of the split", () => {
  it("opens an old config on cards", () => {
    openSplit();
    expect(within(screen.getByRole("group", { name: "Layout" })).getByRole("radio", { name: "Cards", checked: true })).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByRole("heading", { name: "Food" })).toBeTruthy();
  });

  it("keeps the table choice after a remount", async () => {
    openSplit();
    fireEvent.click(screen.getByRole("radio", { name: "Table" }));
    expect(table()).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Food" })).toBeNull();
    await waitFor(() => expect(saved().splitLayout).toBe("table"));

    cleanup();
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Split" }));
    expect(table()).toBeTruthy();
  });

  it("updates the amount and the totals when the share changes", () => {
    openTable();
    fireEvent.change(field("Food: share of this payday"), { target: { value: "25" } });
    expect(field("Food: amount of this payday").value).toBe("250");
    expect(row("Total").textContent).toContain("55%");
    expect(row("Total").textContent).toContain("₱550.00");
  });

  it("stores the percent behind an edited amount", async () => {
    openTable();
    fireEvent.change(field("Food: amount of this payday"), { target: { value: "125" } });
    expect(field("Food: share of this payday").value).toBe("12.5");
    await waitFor(() => expect(saved().categories[0].percent).toBe(12.5));
  });

  it("says an overspent row is over budget, by a positive amount", () => {
    openTable({
      expenses: [{ id: "e", title: "Lunch", amount: 650, categoryId: "food", categoryName: "Food", created_at: "2026-09-30T12:00:00Z" }],
    });
    // Once in the Left column, once under the name for narrow screens.
    const over = within(row("Food")).getAllByText(/Over budget/);
    expect(over).toHaveLength(2);
    for (const el of over) {
      expect(el.textContent).toBe("Over budget ₱150.00");
      expect(el.className).toContain("text-over");
    }
    expect(within(row("Travel")).queryByText(/Over budget/)).toBeNull();
    expect(row("Total").textContent).toContain("₱650.00");
  });

  it("restores a deleted row with Undo", () => {
    openTable();
    fireEvent.click(screen.getByRole("button", { name: "Options for Food" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete category" }));
    expect(within(table()).queryByRole("rowheader", { name: /^Food/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(row("Food")).toBeTruthy();
  });

  it("adds a row, starting from none", () => {
    openTable({ categories: [] });
    expect(screen.queryByRole("table")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add your first category" }));
    expect(row("New category")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Add category" }));
    expect(within(table()).getAllByRole("rowheader", { name: /^New category/ })).toHaveLength(2);
  });
});
