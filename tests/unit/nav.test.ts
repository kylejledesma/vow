import { describe, expect, it } from "vitest";
import { isTabActive } from "@/lib/nav";

describe("isTabActive", () => {
  it("matches the tab's own route", () => {
    expect(isTabActive("/home", "/home")).toBe(true);
  });

  it("matches a sub-route of the tab", () => {
    expect(isTabActive("/more/people", "/more")).toBe(true);
  });

  it("does not match a different tab", () => {
    expect(isTabActive("/schedule", "/home")).toBe(false);
  });

  it("does not match a route that merely shares a prefix", () => {
    expect(isTabActive("/homebrew", "/home")).toBe(false);
  });
});
