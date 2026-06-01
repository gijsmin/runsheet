import { describe, expect, it } from "vitest";
import {
  type EventLifecycleStatus,
  selectEventLifecycleActions,
} from "@/modules/events/lib/event-lifecycle-actions";

const select = (status: EventLifecycleStatus, permissions: readonly string[]) =>
  selectEventLifecycleActions({ status, permissions });

describe("selectEventLifecycleActions", () => {
  it("shows archive and delete for active events when permissions allow", () => {
    expect(select("ACTIVE", ["event.archive", "event.delete"])).toEqual([
      "archive",
      "delete",
    ]);
  });

  it("shows restore and delete for archived events when permissions allow", () => {
    expect(select("ARCHIVED", ["event.restore", "event.delete"])).toEqual([
      "restore",
      "delete",
    ]);
  });

  it("hides lifecycle actions without matching permissions", () => {
    expect(select("ACTIVE", [])).toEqual([]);
    expect(select("ARCHIVED", ["event.archive"])).toEqual([]);
  });

  it("keeps draft events without danger-zone lifecycle actions", () => {
    expect(
      select("DRAFT", ["event.archive", "event.restore", "event.delete"]),
    ).toEqual([]);
  });
});
