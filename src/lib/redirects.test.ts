import { describe, expect, it } from "vitest";

import { safeNextPath } from "./redirects";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/programs?week=2")).toBe("/programs?week=2");
  });

  it.each([undefined, null, "", "programs", "//evil.example", "/\\evil.example", "https://evil.example"])(
    "falls back for %s",
    (value) => {
      expect(safeNextPath(value)).toBe("/today");
    },
  );
});
