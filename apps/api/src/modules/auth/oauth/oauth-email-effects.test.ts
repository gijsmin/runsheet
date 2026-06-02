import type { PubSubPublisher } from "@runsheet/pubsub";
import type { FastifyRequest } from "fastify";
import { describe, expect, it, vi } from "vitest";
import { publishAuthEmailSendRequests } from "../helpers/email-publish";
import { publishOAuthLinkedIdentityEmail } from "./oauth-email-effects";

vi.mock("../helpers/email-publish", () => ({
  publishAuthEmailSendRequests: vi.fn(),
}));

describe("publishOAuthLinkedIdentityEmail", () => {
  it("publishes a queued linked-identity email request with request correlation", async () => {
    const pubsub = {} as PubSubPublisher;

    await publishOAuthLinkedIdentityEmail({
      pubsub,
      linkedEmailId: "email_1",
      request: { id: "req_1" } as FastifyRequest,
      actorId: "user_1",
    });

    expect(publishAuthEmailSendRequests).toHaveBeenCalledWith({
      pubsub,
      outboxIds: ["email_1"],
      correlationId: "req_1",
      actorId: "user_1",
    });
  });

  it("keeps the publish call harmless when no linked email was queued", async () => {
    const pubsub = {} as PubSubPublisher;

    await publishOAuthLinkedIdentityEmail({
      pubsub,
      linkedEmailId: undefined,
      request: { id: "req_2" } as FastifyRequest,
      actorId: "user_2",
    });

    expect(publishAuthEmailSendRequests).toHaveBeenCalledWith({
      pubsub,
      outboxIds: [],
      correlationId: "req_2",
      actorId: "user_2",
    });
  });
});
