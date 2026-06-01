import { processBillingOutboxRowById } from "@runsheet/billing/outbox";
import { describe, expect, it, vi } from "vitest";
import { createBillingActionRequestedHandler } from "./billing-action-requested";

vi.mock("@runsheet/billing/outbox", () => ({
  processBillingOutboxRowById: vi.fn(),
}));

// biome-ignore lint/suspicious/noExplicitAny: handler reads only payload/metadata; deps are faked
const deps: any = {
  db: {},
  repos: {},
  emailProvider: {},
  emailWorkerConfig: {},
  billingStripe: { kind: "stripe" },
  billingMaxAttempts: 6,
  billingLeaseSeconds: 600,
};

const message = (payload: unknown) =>
  ({
    id: "msg-1",
    topic: "billingActionRequested",
    payload,
    metadata: { deliveryAttempt: 1 },
    // biome-ignore lint/suspicious/noExplicitAny: minimal ReceivedMessage stand-in
  }) as any;

describe("billingActionRequested handler", () => {
  it("processes the billing outbox row identified by the payload outboxId", async () => {
    vi.mocked(processBillingOutboxRowById).mockResolvedValue("processed");
    const handler = createBillingActionRequestedHandler(deps);

    await handler(message({ outboxId: "outbox-1", workspaceId: "ws-1" }));

    expect(processBillingOutboxRowById).toHaveBeenCalledWith(
      expect.objectContaining({ billingStripe: deps.billingStripe }),
      expect.objectContaining({
        outboxId: "outbox-1",
        leaseSeconds: deps.billingLeaseSeconds,
      }),
    );
  });

  it("propagates unexpected errors instead of acking, so Pub/Sub redelivers", async () => {
    vi.mocked(processBillingOutboxRowById).mockRejectedValue(
      new Error("stripe outage"),
    );
    const handler = createBillingActionRequestedHandler(deps);

    await expect(handler(message({ outboxId: "outbox-1" }))).rejects.toThrow(
      "stripe outage",
    );
  });
});
