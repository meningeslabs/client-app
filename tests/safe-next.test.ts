import { describe, expect, it } from "vitest";
import { safeNextPath } from "../apps/client/lib/safe-next";

describe("safeNextPath", () => {
  it("keeps internal paths", () => {
    expect(safeNextPath("/offers/abc")).toBe("/offers/abc");
    expect(safeNextPath(null)).toBe("/dashboard");
  });

  it("blocks open redirects and auth loops", () => {
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    // Browsers turn "\" into "/", so this would become //evil.example.
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\\/evil.example")).toBe("/dashboard");
    expect(safeNextPath("/auth/login")).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
  });
});
