import { processEmailOutboxRowById } from "@runsheet/email/worker";
import { describe, expect, it, vi } from "vitest";
import { createEmailSendRequestedHandler } from "./email-send-requested";

vi.mock("@runsheet/email/worker", () => ({
  processEmailOutboxRowById: vi.fn(),
}));

// biome-ignore lint/suspicious/noExplicitAny: handler reads only payload/metadata; deps are faked
const deps: any = {
  db: {},
  repos: {},
  emailProvider: {},
  emailWorkerConfig: {},
  billingStripe: {},
  billingMaxAttempts: 6,
};

const message = (payload: unknown) =>
  ({
    id: "msg-1",
    topic: "emailSendRequested",
    payload,
    metadata: { deliveryAttempt: 1 },
    // biome-ignore lint/suspicious/noExplicitAny: minimal ReceivedMessage stand-in
  }) as any;

describe("emailSendRequested handler", () => {
  it("processes the outbox row identified by the payload outboxId", async () => {
    vi.mocked(processEmailOutboxRowById).mockResolvedValue({ outcome: "sent" });
    const handler = createEmailSendRequestedHandler(deps);

    await handler(message({ outboxId: "outbox-1", workspaceId: "ws-1" }));

    expect(processEmailOutboxRowById).toHaveBeenCalledWith(
      expect.objectContaining({ outboxId: "outbox-1" }),
    );
  });

  it("propagates unexpected errors instead of acking, so Pub/Sub redelivers", async () => {
    vi.mocked(processEmailOutboxRowById).mockRejectedValue(
      new Error("database unavailable"),
    );
    const handler = createEmailSendRequestedHandler(deps);

    await expect(handler(message({ outboxId: "outbox-1" }))).rejects.toThrow(
      "database unavailable",
    );
  });
});
