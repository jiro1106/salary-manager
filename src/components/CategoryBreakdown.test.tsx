// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../App";
import type { Config, SplitLayout, SubCategory } from "../types";

const KEY = "salary-manager:config";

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

const openSplit = (splitLayout: SplitLayout, subs?: SubCategory[]) => {
  const config: Config = {
    salary: 1000,
    categories: [{ id: "needs", name: "Needs", icon: "Wallet", color: "#ff8fa3", percent: 50, subs }],
    splitLayout,
  };
  localStorage.setItem(KEY, JSON.stringify(config));
  render(<App />);
  fireEvent.click(screen.getByRole("tab", { name: "Split" }));
};
const toggle = () => screen.getByRole("button", { name: /^Needs:/ });
const noToggle = () => expect(screen.queryByRole("button", { name: /^Needs:/ })).toBeNull();
const openMenu = () => fireEvent.click(screen.getByRole("button", { name: "Options for Needs" }));
const field = (name: string) => screen.getByRole("textbox", { name }) as HTMLInputElement;
// Number fields hold what was typed until they lose focus.
const type = (name: string, value: string) => {
  const input = field(name);
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
};

describe.each<SplitLayout>(["cards", "table"])("category breakdown in %s", (layout) => {
  it("shows nothing until started from the menu, links percent and pesos, and saves it", async () => {
    openSplit(layout);
    noToggle();
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Show breakdown" }));
    expect(screen.getByRole("dialog", { name: "Needs breakdown" })).toBeTruthy();
    // On the heading, not a field: a field would bring up the phone keyboard over the dialog.
    const heading = screen.getByRole("heading", { name: "Needs breakdown" });
    expect(document.activeElement).toBe(heading);
    fireEvent.keyDown(heading, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Done" }));

    type("Item 1: name", "Food");
    type("Food: share of Needs", "40");
    expect(field("Food: amount of Needs").value).toBe("200");
    expect(toggle().textContent).toContain("1 item · ₱300.00 left to assign");

    type("Food: amount of Needs", "600");
    expect(field("Food: share of Needs").value).toBe("120");
    expect(toggle().textContent).toContain("over by ₱100.00");

    type("Food: amount of Needs", "500");
    expect(toggle().textContent).toContain("all assigned");
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem(KEY)!).categories[0].subs).toMatchObject([{ name: "Food", percent: 100 }]),
    );
  });

  it("opens and closes, and restores a deleted item with Undo", () => {
    openSplit(layout, [{ id: "gym", name: "Gym", percent: 10 }]);
    expect(screen.queryByRole("group", { name: "Gym" })).toBeNull();
    fireEvent.click(toggle());
    fireEvent.click(screen.getByRole("button", { name: "Delete Gym" }));
    noToggle();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    toggle().focus(); // fireEvent.click does not move focus as a real click does.
    fireEvent.click(toggle());
    expect(field("Gym: name").value).toBe("Gym");
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(toggle());
  });

  it("does not open by itself on a visit to the tab when its one item was left blank", () => {
    openSplit(layout, [{ id: "blank", name: "", percent: 0 }]);
    expect(screen.queryByRole("dialog")).toBeNull();
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Hide breakdown" }));
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Show breakdown" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("tab", { name: "Salary" }));
    fireEvent.click(screen.getByRole("tab", { name: "Split" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(toggle());
    expect(screen.getByRole("dialog", { name: "Needs breakdown" })).toBeTruthy();
  });

  it("hides from the menu and keeps the items for when it is shown again", async () => {
    openSplit(layout, [{ id: "gym", name: "Gym", percent: 10 }]);
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Hide breakdown" }));
    noToggle();
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem(KEY)!).categories[0]).toMatchObject({ subs: [{ name: "Gym" }], subsHidden: true }),
    );
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Show breakdown" }));
    fireEvent.click(toggle());
    expect(field("Gym: name").value).toBe("Gym");
  });
});
