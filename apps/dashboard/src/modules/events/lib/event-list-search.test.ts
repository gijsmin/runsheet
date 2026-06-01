import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildEventsVariables,
  parseEventListSearch,
  scheduleDebouncedEventListSearchChange,
} from "@/modules/events/lib/event-list-search";

describe("parseEventListSearch", () => {
  it("normalizes invalid params to stable defaults", () => {
    expect(
      parseEventListSearch({
        view: "sideways",
        search: "  Mainstage  ",
        sort: "name",
        dir: "up",
      }),
    ).toEqual({
      view: "all",
      search: "Mainstage",
      sort: "date",
      dir: "desc",
    });
  });

  it("omits empty search text", () => {
    expect(parseEventListSearch({ search: "   " })).toEqual({
      view: "all",
      sort: "date",
      dir: "desc",
    });
  });
});

describe("buildEventsVariables", () => {
  it("maps draft search to status filter and updated sort", () => {
    expect(
      buildEventsVariables("runsheet", {
        view: "draft",
        search: "Launch",
        sort: "updated",
        dir: "asc",
      }),
    ).toEqual({
      workspaceSlug: "runsheet",
      first: 25,
      filter: { status: "DRAFT", search: "Launch" },
      sort: { field: "UPDATED", direction: "ASC" },
    });
  });

  it("maps active view to schedule state without status", () => {
    expect(
      buildEventsVariables("runsheet", {
        view: "active",
        sort: "date",
        dir: "desc",
      }),
    ).toEqual({
      workspaceSlug: "runsheet",
      first: 25,
      filter: { scheduleState: "CURRENT" },
      sort: { field: "DATE", direction: "DESC" },
    });
  });

  it("omits filter when all events have no active search", () => {
    expect(
      buildEventsVariables("runsheet", {
        view: "all",
        sort: "date",
        dir: "desc",
      }),
    ).toEqual({
      workspaceSlug: "runsheet",
      first: 25,
      sort: { field: "DATE", direction: "DESC" },
    });
  });

  it("includes explicit pagination args when provided", () => {
    expect(
      buildEventsVariables(
        "runsheet",
        {
          view: "all",
          sort: "date",
          dir: "desc",
        },
        { first: 50, after: "cursor-1" },
      ),
    ).toEqual({
      workspaceSlug: "runsheet",
      first: 50,
      after: "cursor-1",
      sort: { field: "DATE", direction: "DESC" },
    });
  });
});

describe("scheduleDebouncedEventListSearchChange", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("dispatches the normalized search text after the debounce delay", () => {
    const onSearchChange = vi.fn();

    scheduleDebouncedEventListSearchChange({
      search: { view: "all", sort: "date", dir: "desc" },
      value: "  Mainstage  ",
      delayMs: 250,
      onSearchChange,
    });

    expect(onSearchChange).not.toHaveBeenCalled();
    vi.advanceTimersByTime(249);
    expect(onSearchChange).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onSearchChange).toHaveBeenCalledWith({
      view: "all",
      search: "Mainstage",
      sort: "date",
      dir: "desc",
    });
  });

  it("cancels a pending search dispatch when cleanup runs", () => {
    const onSearchChange = vi.fn();
    const cancel = scheduleDebouncedEventListSearchChange({
      search: { view: "all", sort: "date", dir: "desc" },
      value: "Launch",
      delayMs: 250,
      onSearchChange,
    });

    cancel?.();
    vi.advanceTimersByTime(250);

    expect(onSearchChange).not.toHaveBeenCalled();
  });

  it("does not schedule when the normalized search is unchanged", () => {
    const onSearchChange = vi.fn();

    const cancel = scheduleDebouncedEventListSearchChange({
      search: {
        view: "all",
        search: "Launch",
        sort: "date",
        dir: "desc",
      },
      value: "  Launch  ",
      delayMs: 250,
      onSearchChange,
    });

    expect(cancel).toBeUndefined();
    vi.advanceTimersByTime(250);
    expect(onSearchChange).not.toHaveBeenCalled();
  });
});
