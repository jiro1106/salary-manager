// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Hints from "./Hints";
import IconButton from "./IconButton";

afterEach(cleanup);

it("shows an icon's hint while hovered, and drops it on leaving or clicking", () => {
  render(
    <>
      <IconButton label="Delete Food" hint="Delete" onClick={() => {}}>x</IconButton>
      <IconButton label="Settings" onClick={() => {}}>y</IconButton>
      <Hints />
    </>,
  );
  const remove = screen.getByRole("button", { name: "Delete Food" });

  fireEvent.pointerOver(remove);
  expect(screen.getByText("Delete")).toBeTruthy();
  fireEvent.pointerOver(document.body);
  expect(screen.queryByText("Delete")).toBeNull();

  // No hint of its own: the label is short enough to be it.
  const settings = screen.getByRole("button", { name: "Settings" });
  fireEvent.pointerOver(settings);
  expect(screen.getByText("Settings")).toBeTruthy();
  fireEvent.click(settings);
  expect(screen.queryByText("Settings")).toBeNull();
});
