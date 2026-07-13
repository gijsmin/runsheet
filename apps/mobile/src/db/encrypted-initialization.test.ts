import { describe, expect, it, vi } from "vitest";
import {
  type EncryptedSqliteHandle,
  initializeEncryptedSqlite,
} from "./encrypted-initialization";

const key = "ab".repeat(32);

const harness = () => {
  const calls: string[] = [];
  const database: EncryptedSqliteHandle = {
    execSync: vi.fn((sql) => calls.push(sql)),
    getFirstSync: vi.fn((sql: string): unknown => {
      calls.push(sql);
      return sql === "PRAGMA cipher_version"
        ? { cipher_version: "4.6.1" }
        : { count: 0 };
    }),
    closeSync: vi.fn(),
  };
  return { calls, database };
};

describe("initializeEncryptedSqlite", () => {
  it("applies the key before every other database statement", async () => {
    const { calls, database } = harness();
    const opened = await initializeEncryptedSqlite({
      readKey: async () => key,
      generateKey: async () => {
        throw new Error("must not generate");
      },
      saveKey: async () => {
        throw new Error("must not save");
      },
      open: () => database,
    });

    expect(opened).toBe(database);
    expect(calls[0]).toBe(`PRAGMA key = "x'${key}'"`);
    expect(calls).toEqual([
      `PRAGMA key = "x'${key}'"`,
      "PRAGMA cipher_version",
      "SELECT count(*) FROM sqlite_master",
      "PRAGMA journal_mode = WAL",
      "PRAGMA foreign_keys = ON",
    ]);
  });

  it("persists a new key before opening the database", async () => {
    const { database } = harness();
    const order: string[] = [];
    await initializeEncryptedSqlite({
      readKey: async () => null,
      generateKey: async () => key,
      saveKey: async () => {
        order.push("save");
      },
      open: () => {
        order.push("open");
        return database;
      },
    });
    expect(order).toEqual(["save", "open"]);
  });

  it("does not open when key retrieval fails", async () => {
    const open = vi.fn();
    await expect(
      initializeEncryptedSqlite({
        readKey: async () => {
          throw new Error("secure store unavailable");
        },
        generateKey: async () => key,
        saveKey: async () => {},
        open,
      }),
    ).rejects.toThrow("secure store unavailable");
    expect(open).not.toHaveBeenCalled();
  });

  it("closes without deleting when the key or cipher check fails", async () => {
    const { database } = harness();
    vi.mocked(database.getFirstSync).mockImplementation(() => {
      throw new Error("file is not a database");
    });
    await expect(
      initializeEncryptedSqlite({
        readKey: async () => key,
        generateKey: async () => key,
        saveKey: async () => {},
        open: () => database,
      }),
    ).rejects.toThrow("file is not a database");
    expect(database.closeSync).toHaveBeenCalledOnce();
  });
});
