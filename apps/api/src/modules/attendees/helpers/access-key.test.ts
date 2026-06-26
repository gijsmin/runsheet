import type { Attendee, Repositories } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import {
  createWithUniqueAccessKey,
  regenerateAttendeeAccessKey,
} from "./access-key";

const ACCESS_KEY_SHAPE = /^[A-Za-z0-9]{24}$/;

/** A Postgres unique-violation-shaped error (SQLSTATE 23505) on a named constraint. */
const uniqueViolation = (constraint = "attendees_access_key_unique"): Error =>
  Object.assign(new Error("duplicate key"), {
    code: "23505",
    constraint_name: constraint,
  });

const fakeAttendee = (accessKey: string): Attendee =>
  ({ id: "att-1", accessKey }) as unknown as Attendee;

type SetAccessKey = Repositories["attendees"]["setAccessKey"];

const reposWith = (setAccessKey: SetAccessKey): Repositories =>
  ({ attendees: { setAccessKey } }) as unknown as Repositories;

describe("createWithUniqueAccessKey", () => {
  it("returns the run result on the first success", async () => {
    let calls = 0;
    const result = await createWithUniqueAccessKey(async () => {
      calls += 1;
      return { id: "att-1" };
    });
    expect(result).toEqual({ id: "att-1" });
    expect(calls).toBe(1);
  });

  it("retries the operation on an access-key collision, then succeeds", async () => {
    let calls = 0;
    const result = await createWithUniqueAccessKey(async () => {
      calls += 1;
      if (calls < 3) throw uniqueViolation();
      return "ok";
    });
    expect(calls).toBe(3);
    expect(result).toBe("ok");
  });

  it("propagates a non-unique error without retrying", async () => {
    let calls = 0;
    await expect(
      createWithUniqueAccessKey(async () => {
        calls += 1;
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(calls).toBe(1);
  });

  it("does not retry a unique violation on a different constraint", async () => {
    let calls = 0;
    const other = uniqueViolation("attendees_event_display_number_unique");
    await expect(
      createWithUniqueAccessKey(async () => {
        calls += 1;
        throw other;
      }),
    ).rejects.toBe(other);
    expect(calls).toBe(1);
  });
});

describe("regenerateAttendeeAccessKey", () => {
  it("generates a key, stores it via setAccessKey, and returns the raw value", async () => {
    const setAccessKey: SetAccessKey = vi.fn(async ({ accessKey }) =>
      fakeAttendee(accessKey),
    );
    const result = await regenerateAttendeeAccessKey(
      reposWith(setAccessKey),
      "att-1",
    );

    expect(result.accessKey).toMatch(ACCESS_KEY_SHAPE);
    expect(result.attendee.accessKey).toBe(result.accessKey);
    expect(setAccessKey).toHaveBeenCalledTimes(1);
  });

  it("retries generation on a unique-violation collision, then succeeds", async () => {
    let calls = 0;
    const setAccessKey: SetAccessKey = vi.fn(async ({ accessKey }) => {
      calls += 1;
      if (calls < 3) throw uniqueViolation();
      return fakeAttendee(accessKey);
    });

    const result = await regenerateAttendeeAccessKey(
      reposWith(setAccessKey),
      "att-1",
    );

    expect(calls).toBe(3);
    expect(result.accessKey).toMatch(ACCESS_KEY_SHAPE);
  });

  it("propagates a non-unique error without retrying", async () => {
    const setAccessKey: SetAccessKey = vi.fn(async () => {
      throw new Error("boom");
    });

    await expect(
      regenerateAttendeeAccessKey(reposWith(setAccessKey), "att-1"),
    ).rejects.toThrow("boom");
    expect(setAccessKey).toHaveBeenCalledTimes(1);
  });
});
