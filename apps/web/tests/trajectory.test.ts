import { describe, expect, it } from "vitest";
import { frentes, groupFrontsByYear } from "../src/data";

describe("groupFrontsByYear", () => {
  it("groups fronts by start year in ascending order", () => {
    const groups = groupFrontsByYear(frentes);
    expect(groups.map((group) => group.year)).toEqual([2020, 2022, 2025, 2026]);
    expect(
      groups.map((group) => group.fronts.map((front) => front.id)),
    ).toEqual([
      ["fundamentos"],
      ["lowcode-ao-codigo"],
      ["sistemas", "jogos"],
      ["vectora", "web", "briefingjs"],
    ]);
  });

  it("keeps every front exactly once", () => {
    const grouped = groupFrontsByYear(frentes).flatMap((group) => group.fronts);
    expect(grouped).toHaveLength(frentes.length);
    expect(new Set(grouped.map((front) => front.id)).size).toBe(frentes.length);
  });
});
