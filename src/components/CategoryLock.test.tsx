// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import App from "../App";
import type { Category, Config, SplitLayout } from "../types";

const KEY = "salary-manager:config";
const categories: Category[] = [
  { id: "rent", name: "Rent", icon: "Wallet", color: "#e6e6e6", percent: 35 },
  { id: "food", name: "Food", icon: "ShoppingBag", color: "#a5e34d", percent: 65 },
];
const expenses = [
  { id: "e", title: "Rent", amount: 3500, categoryId: "rent", categoryName: "Rent", created_at: "2026-09-30T12:00:00Z" },
];

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  });
  vi.stubGlobal("matchMedia", () => ({ matches: true, addListener() {}, removeListener() {} }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const saved = (): Config => JSON.parse(localStorage.getItem(KEY)!);
const tab = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));
const open = (splitLayout: SplitLayout = "cards") => {
  localStorage.setItem(KEY, JSON.stringify({ salary: 10000, categories, expenses, splitLayout }));
  render(<App />);
  tab("Split");
};
const input = (name: string) => screen.getByRole("textbox", { name }) as HTMLInputElement;
const amount = (name: string) => input(`${name}: amount of this payday`);
const editSalary = (value: string) => {
  tab("Salary");
  fireEvent.click(screen.getByRole("button", { name: "Edit salary" }));
  const field = input("Take-home pay in pesos");
  fireEvent.change(field, { target: { value } });
  fireEvent.keyDown(field, { key: "Enter" });
  tab("Split");
};
const lock = () => fireEvent.click(screen.getByRole("button", { name: "Lock Rent at ₱3,500.00 every payday" }));
const unlock = () => fireEvent.click(screen.getByRole("button", { name: "Unlock Rent, fixed at ₱3,500.00" }));

describe("locking a category's amount", () => {
  it.each<SplitLayout>(["cards", "table"])("holds it when the salary changes, in %s", (layout) => {
    open(layout);
    lock();
    expect(amount("Rent").disabled).toBe(true);
    expect(input("Rent: share of this payday").disabled).toBe(true);
    expect(amount("Food").disabled).toBe(false);

    editSalary("14000");
    expect(amount("Rent").value).toBe("3500");
    expect(input("Rent: share of this payday").value).toBe("25");
    expect(amount("Food").value).toBe("9100");
    // 25% + 65%: the freed money is reported.
    expect(screen.getByText("₱1,400.00")).toBeTruthy();
  });

  it("holds it through a new payday and a reload", async () => {
    open();
    lock();
    tab("Salary");
    fireEvent.click(screen.getByRole("button", { name: "Start new payday" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByRole("textbox"), { target: { value: "13333" } });
    fireEvent.click(dialog.getByRole("button", { name: "Start new payday" }));
    await waitFor(() => expect(saved().categories[0].fixed).toBe(3500));
    // The closed payday keeps the share it had.
    expect(saved().pastPaydays![0].categories[0].percent).toBe(35);

    await waitFor(() => expect(saved().salary).toBe(13333));
    cleanup();
    render(<App />);
    tab("Split");
    expect(amount("Rent").value).toBe("3500");
    expect(amount("Rent").disabled).toBe(true);
  });

  it("moves with the salary again once unlocked", async () => {
    open();
    lock();
    editSalary("14000");
    unlock();
    expect(amount("Rent").value).toBe("3500");
    expect(amount("Rent").disabled).toBe(false);
    editSalary("28000");
    expect(amount("Rent").value).toBe("7000");
    await waitFor(() => expect(saved().categories[0]).not.toHaveProperty("fixed"));
  });

  it("holds it when a delete is undone after the salary changed", () => {
    open();
    lock();
    fireEvent.click(screen.getByRole("button", { name: "Options for Rent" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete category" }));
    editSalary("20000");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(amount("Rent").value).toBe("3500");
  });

  it("is not over budget when spent to the centavo at an awkward salary", () => {
    open();
    lock();
    for (const salary of ["13333", "27001.37", "9999.99"]) {
      editSalary(salary);
      expect(screen.queryByText("Over budget")).toBeNull();
    }
  });
});
