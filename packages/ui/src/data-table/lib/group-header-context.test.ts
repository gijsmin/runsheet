import { describe, expect, it, vi } from "vitest";
import { resolveGroupHeaderContext } from "./group-header-context";

describe("resolveGroupHeaderContext", () => {
  it("prefers consumer metadata count and wires the group toggle", () => {
    const toggle = vi.fn();
    const context = resolveGroupHeaderContext({
      item: {
        type: "group",
        key: "group:approved",
        groupKey: "approved",
        count: 2,
        isExpanded: true,
      },
      config: {
        enabled: true,
        groupOrder: ["approved"],
        getGroupKey: () => "approved",
        getGroupLabel: (key) => key.toUpperCase(),
        getGroupMeta: () => ({ count: 8, tone: "success" }),
      },
      grouping: {
        enabled: true,
        collapsible: true,
        isExpanded: () => true,
        toggle,
      },
    });

    expect(context).toMatchObject({
      groupKey: "approved",
      label: "APPROVED",
      meta: { count: 8, tone: "success" },
      isExpanded: true,
      collapsible: true,
    });

    context?.toggle();
    expect(toggle).toHaveBeenCalledWith("approved");
  });
});
