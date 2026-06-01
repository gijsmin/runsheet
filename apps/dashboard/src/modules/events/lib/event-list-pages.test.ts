import { describe, expect, it } from "vitest";
import {
  appendEventListRows,
  createEventListRequestKey,
} from "@/modules/events/lib/event-list-pages";

describe("appendEventListRows", () => {
  it("appends new rows while skipping duplicate row IDs", () => {
    const currentRows = [
      { id: "evt-1", name: "Launch" },
      { id: "evt-2", name: "Summit" },
    ];
    const nextRows = [
      { id: "evt-2", name: "Summit duplicate" },
      { id: "evt-3", name: "Afterparty" },
    ];

    expect(appendEventListRows(currentRows, nextRows, (row) => row.id)).toEqual(
      [
        { id: "evt-1", name: "Launch" },
        { id: "evt-2", name: "Summit" },
        { id: "evt-3", name: "Afterparty" },
      ],
    );
  });
});

describe("createEventListRequestKey", () => {
  it("changes when workspace, view, search, sort, or direction changes", () => {
    const baseSearch = {
      view: "all",
      search: "Main",
      sort: "date",
      dir: "desc",
    } as const;
    const baseKey = createEventListRequestKey("workspace-a", baseSearch);

    expect(createEventListRequestKey("workspace-b", baseSearch)).not.toBe(
      baseKey,
    );
    expect(
      createEventListRequestKey("workspace-a", {
        ...baseSearch,
        view: "draft",
      }),
    ).not.toBe(baseKey);
    expect(
      createEventListRequestKey("workspace-a", {
        ...baseSearch,
        search: "VIP",
      }),
    ).not.toBe(baseKey);
    expect(
      createEventListRequestKey("workspace-a", {
        ...baseSearch,
        sort: "updated",
      }),
    ).not.toBe(baseKey);
    expect(
      createEventListRequestKey("workspace-a", {
        ...baseSearch,
        dir: "asc",
      }),
    ).not.toBe(baseKey);
  });
});
