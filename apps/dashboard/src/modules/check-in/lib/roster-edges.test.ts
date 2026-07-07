import { describe, expect, it } from "vitest";
import { dedupeRosterEdges } from "./roster-edges";

const edge = (id: string) => ({ node: { id } });

describe("dedupeRosterEdges", () => {
  it("returns edges unchanged when every node id is unique", () => {
    const edges = [edge("a"), edge("b"), edge("c")];
    expect(dedupeRosterEdges(edges)).toEqual(edges);
  });

  it("drops later edges that repeat an earlier node id", () => {
    const result = dedupeRosterEdges([
      edge("a"),
      edge("b"),
      edge("a"),
      edge("c"),
    ]);
    expect(result.map((entry) => entry.node.id)).toEqual(["a", "b", "c"]);
  });

  it("keeps the first occurrence of a duplicate id", () => {
    const first = { node: { id: "a" }, marker: 1 };
    const second = { node: { id: "a" }, marker: 2 };
    expect(dedupeRosterEdges([first, second])).toEqual([first]);
  });

  it("returns an empty list unchanged", () => {
    expect(dedupeRosterEdges([])).toEqual([]);
  });
});
