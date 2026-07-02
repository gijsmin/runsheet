import { describe, expect, it } from "vitest";
import { createWithUniqueAccessKey } from "./access-key";

/** A Postgres unique-violation-shaped error (SQLSTATE 23505) on a named constraint. */
const uniqueViolation = (constraint = "attendees_access_key_unique"): Error =>
  Object.assign(new Error("duplicate key"), {
    code: "23505",
    constraint_name: constraint,
  });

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
