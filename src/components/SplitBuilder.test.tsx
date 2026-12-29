// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import App from "../App";
import type { Category, Config } from "../types";
import type { Template } from "../lib/templates";

const KEY = "salary-manager:config";
const categories: Category[] = [
  { id: "food", name: "Food", icon: "ShoppingBag", color: "#e6e6e6", percent: 100 },
];
const mine: Template = {
  id: "mine",
  name: "My split",
  description: "Your own split.",
  categories: [
    { name: "Rent", icon: "Landmark", color: "#5FD8D3", percent: 25 },
    { name: "Fun", icon: "Wallet", color: "#FFD23F", percent: 75 },
  ],
};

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const saved = (): Config => JSON.parse(localStorage.getItem(KEY)!);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const field = (name: string | RegExp) => screen.getByRole("textbox", { name }) as HTMLInputElement;
const type = (name: string | RegExp, value: string) => fireEvent.change(field(name), { target: { value } });
const card = (name: string) => screen.getByRole("heading", { name }).closest("article")!;

const openGallery = (config: Partial<Config> = {}) => {
  localStorage.setItem(KEY, JSON.stringify({ salary: 20000, categories, ...config }));
  const view = render(<App />);
  fireEvent.click(screen.getByRole("tab", { name: "Split" }));
  fireEvent.click(button(/^Change template/));
  return view;
};
const choose = (name: string, action: "Edit" | "Delete") => {
  fireEvent.click(button(`Options for ${name}`));
  fireEvent.click(screen.getByRole("menuitem", { name: action }));
};
const apply = (name: string) => {
  fireEvent.click(within(card(name)).getByRole("button", { name: "Replace my split" }));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Replace my split" }));
};

describe("custom splits", () => {
  it("creates a split in pesos, stores percents and survives a reload", async () => {
    const view = openGallery();
    fireEvent.click(button("Create your own"));
    type("Split name", "  House  ");
    type("Category 1", " Rent ");
    type("Rent: amount of this payday", "5000");
    expect(field("Rent: share of this payday").value).toBe("25");
    fireEvent.click(button("Save split"));

    expect(screen.getByText('Saved "House"')).toBeTruthy();
    await waitFor(() => expect(saved().savedSplits).toEqual([
      {
        id: expect.any(String),
        name: "House",
        description: "Your own split.",
        categories: [{ name: "Rent", icon: "Wallet", color: "#FF8FA3", percent: 25 }],
      },
    ]));
    expect(saved().categories).toEqual(categories);

    view.unmount();
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Split" }));
    fireEvent.click(button(/^Change template/));
    expect(within(card("House")).getByText("25%")).toBeTruthy();
  });

  it("applies a saved split, names it in the masthead and scales it with the salary", async () => {
    openGallery({ savedSplits: [mine] });
    apply("My split");
    expect(button("Change template. Currently My split, 25 / 75")).toBeTruthy();
    expect(field("Rent: amount of this payday").value).toBe("5000");

    fireEvent.click(screen.getByRole("tab", { name: "Salary" }));
    fireEvent.click(button("Edit salary"));
    type("Take-home pay in pesos", "40000");
    fireEvent.click(button(/^Save/));
    fireEvent.click(screen.getByRole("tab", { name: "Split" }));
    expect(field("Rent: amount of this payday").value).toBe("10000");

    fireEvent.click(button(/^Change template/));
    expect(within(card("My split")).getByRole("button", { name: "Already your split" })).toBeTruthy();
  });

  it("edits a saved split without changing the split in use", async () => {
    openGallery({ savedSplits: [mine] });
    apply("My split");
    fireEvent.click(button(/^Change template/));
    choose("My split", "Edit");
    type("Rent: share of this payday", "30");
    type("Split name", "Tighter");
    fireEvent.click(button("Save split"));

    expect(screen.getByText('Updated "Tighter"')).toBeTruthy();
    await waitFor(() => expect(saved().savedSplits).toEqual([
      { ...mine, name: "Tighter", categories: [{ ...mine.categories[0], percent: 30 }, mine.categories[1]] },
    ]));
    expect(saved().categories.map((c) => c.percent)).toEqual([25, 75]);
    fireEvent.click(button("Back to your split"));
    expect(button(/Currently Custom, 25 \/ 75/)).toBeTruthy();
  });

  it("deletes a saved split without changing the split in use", async () => {
    openGallery({ savedSplits: [mine] });
    apply("My split");
    fireEvent.click(button(/^Change template/));
    choose("My split", "Delete");
    expect(within(screen.getByRole("alertdialog")).getByText(/split in use is not changed/)).toBeTruthy();
    fireEvent.click(button("Delete split"));

    expect(screen.queryByRole("heading", { name: "My split" })).toBeNull();
    await waitFor(() => expect(saved().savedSplits).toEqual([]));
    expect(saved().categories.map((c) => c.name)).toEqual(["Rent", "Fun"]);
  });

  it("goes back to the gallery without saving", () => {
    openGallery({ savedSplits: [mine] });
    choose("My split", "Edit");
    type("Split name", "Never saved");
    fireEvent.click(button("Back to splits"));
    expect(card("My split")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Never saved" })).toBeNull();
  });

  it("asks for a split name, a category and every category name", () => {
    openGallery();
    fireEvent.click(button("Create your own"));
    type("Split name", "   ");
    fireEvent.click(button("Save split"));
    expect(screen.getByText("Give the split a name.")).toBeTruthy();
    expect(screen.getByText("Give the category a name.")).toBeTruthy();
    expect(document.activeElement).toBe(field("Split name"));

    type("Split name", "House");
    expect(screen.queryByText("Give the split a name.")).toBeNull();
    type("Category 1", "  ");
    fireEvent.click(button("Save split"));
    expect(document.activeElement).toBe(field("Category 1"));
    expect(field("Category 1").getAttribute("aria-invalid")).toBe("true");

    fireEvent.click(button("Remove Category 1"));
    fireEvent.click(button("Save split"));
    expect(screen.getByText("Add at least one category.")).toBeTruthy();
    expect(document.activeElement).toBe(button("Add category"));
    fireEvent.click(button("Add category"));
    expect(screen.queryByText("Add at least one category.")).toBeNull();
  });

  it("reports unassigned money and still saves", async () => {
    openGallery();
    fireEvent.click(button("Create your own"));
    type("Split name", "Most of it");
    type("Category 1", "Bills");
    type("Bills: share of this payday", "80");
    expect(screen.getByText(/not assigned to a category/).textContent).toBe(
      "₱4,000.00 not assigned to a category · 20% left",
    );
    fireEvent.click(button("Save split"));
    await waitFor(() => expect(saved().savedSplits?.[0].categories[0].percent).toBe(80));
  });

  it("keeps the other rows when a middle one is removed", () => {
    openGallery();
    fireEvent.click(button("Create your own"));
    fireEvent.click(button("Add category"));
    fireEvent.click(button("Add category"));
    ["A", "B", "C"].forEach((name, i) => {
      type(`Category ${i + 1}`, name);
      type(`${name}: share of this payday`, String((i + 1) * 10));
    });
    fireEvent.click(button("Remove B"));
    expect([field("Category 1").value, field("Category 2").value]).toEqual(["A", "C"]);
    expect(field("A: share of this payday").value).toBe("10");
    expect(field("C: share of this payday").value).toBe("30");
  });

  it("lists repeated category names without key warnings", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    openGallery({
      savedSplits: [{ ...mine, categories: [mine.categories[0], { ...mine.categories[1], name: "Rent", percent: 33.3333 }] }],
    });
    expect(within(card("My split")).getAllByText("Rent")).toHaveLength(2);
    expect(within(card("My split")).getByText("33.3%")).toBeTruthy();
    choose("My split", "Edit");
    expect(error.mock.calls.filter(([message]) => String(message).includes("key"))).toEqual([]);
  });

  it("turns pesos off and says why without a salary", () => {
    openGallery({ salary: 0 });
    fireEvent.click(button("Create your own"));
    expect(field("Category 1: amount, set a salary first").disabled).toBe(true);
    expect(screen.getByText("Set a salary first to enter amounts in pesos.")).toBeTruthy();
  });
});
