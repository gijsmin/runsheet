import type { Attendee, Repositories } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import {
  issueAttendeeAccessKey,
  regenerateAttendeeAccessKey,
} from "./access-key";

const ACCESS_KEY_SHAPE = /^[A-Za-z0-9]{24}$/;

/** A Postgres unique-violation-shaped error (SQLSTATE 23505) for the retry path. */
const uniqueViolation = (): Error =>
  Object.assign(new Error("duplicate key"), { code: "23505" });

const fakeAttendee = (accessKey: string): Attendee =>
  ({ id: "att-1", accessKey }) as unknown as Attendee;

type SetAccessKey = Repositories["attendees"]["setAccessKey"];

const reposWith = (setAccessKey: SetAccessKey): Repositories =>
  ({ attendees: { setAccessKey } }) as unknown as Repositories;

describe("issueAttendeeAccessKey", () => {
  it("generates a key, stores it via setAccessKey, and returns the raw value", async () => {
    const setAccessKey: SetAccessKey = vi.fn(async ({ accessKey }) =>
      fakeAttendee(accessKey),
    );
    const result = await issueAttendeeAccessKey(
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

    const result = await issueAttendeeAccessKey(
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
      issueAttendeeAccessKey(reposWith(setAccessKey), "att-1"),
    ).rejects.toThrow("boom");
    expect(setAccessKey).toHaveBeenCalledTimes(1);
  });
});

describe("regenerateAttendeeAccessKey", () => {
  it("uses the same generate + store path and returns a fresh raw key", async () => {
    const setAccessKey: SetAccessKey = vi.fn(async ({ accessKey }) =>
      fakeAttendee(accessKey),
    );
    const result = await regenerateAttendeeAccessKey(
      reposWith(setAccessKey),
      "att-1",
    );

    expect(result.accessKey).toMatch(ACCESS_KEY_SHAPE);
    expect(setAccessKey).toHaveBeenCalledTimes(1);
  });
});
