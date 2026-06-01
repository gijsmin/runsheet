import type { Repositories } from "@runsheet/database";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyUnsubscribeToken } from "./apply";
import { createUnsubscribeToken } from "./token";

const secret = "test-unsubscribe-secret-32";

describe("applyUnsubscribeToken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("idempotently disables a valid configurable type", async () => {
    const repos = createRepos({ userExists: true });
    const token = createUnsubscribeToken(
      { v: 1, uid: "user-1", type: "system.workspace_deactivated" },
      secret,
    );

    await expect(
      applyUnsubscribeToken(repos, { token, secret }),
    ).resolves.toEqual({
      status: "disabled",
      userId: "user-1",
      emailType: "system.workspace_deactivated",
    });

    expect(repos.emailPreferences.upsertOne).toHaveBeenCalledWith({
      userId: "user-1",
      emailType: "system.workspace_deactivated",
      enabled: false,
    });
  });

  it.each([
    ["malformed", "not-a-token"],
    [
      "unknown",
      createUnsubscribeToken(
        { v: 1, uid: "user-1", type: "system.unknown" },
        secret,
      ),
    ],
    [
      "mandatory",
      createUnsubscribeToken(
        { v: 1, uid: "user-1", type: "system.password_changed" },
        secret,
      ),
    ],
  ])("rejects %s tokens generically", async (_case, token) => {
    const repos = createRepos({ userExists: true });

    await expect(
      applyUnsubscribeToken(repos, { token, secret }),
    ).resolves.toEqual({ status: "invalid" });

    expect(repos.emailPreferences.upsertOne).not.toHaveBeenCalled();
  });

  it("rejects missing users generically", async () => {
    const repos = createRepos({ userExists: false });
    const token = createUnsubscribeToken(
      { v: 1, uid: "missing-user", type: "system.workspace_deactivated" },
      secret,
    );

    await expect(
      applyUnsubscribeToken(repos, { token, secret }),
    ).resolves.toEqual({ status: "invalid" });

    expect(repos.emailPreferences.upsertOne).not.toHaveBeenCalled();
  });
});

const createRepos = (args: { userExists: boolean }) =>
  ({
    users: {
      findById: vi.fn(async (id: string) => (args.userExists ? { id } : null)),
    },
    emailPreferences: {
      upsertOne: vi.fn(async () => ({})),
    },
  }) as unknown as Repositories;
