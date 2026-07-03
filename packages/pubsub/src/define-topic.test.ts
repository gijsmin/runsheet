import { describe, expect, it } from "vitest";
import { z } from "zod";
import { DeliveryPolicy, PubSubChannel } from "./constants";
import { defineTopic } from "./define-topic";

describe("defineTopic", () => {
  it("preserves name, channel, and schema reference", () => {
    const schema = z.object({ workspaceId: z.uuid() });
    const definition = defineTopic({
      name: "workspace.member.invited.v1",
      channel: PubSubChannel.WorkspaceEvents,
      schema,
    });

    expect(definition.name).toBe("workspace.member.invited.v1");
    expect(definition.channel).toBe(PubSubChannel.WorkspaceEvents);
    expect(definition.schema).toBe(schema);
  });

  it("defaults schemaVersion to 1 and deliveryPolicy to futureOnly when omitted", () => {
    const definition = defineTopic({
      name: "email.send.requested.v1",
      channel: PubSubChannel.Email,
      schema: z.object({ outboxId: z.uuid() }),
    });

    expect(definition.schemaVersion).toBe(1);
    expect(definition.deliveryPolicy).toBe(DeliveryPolicy.FutureOnly);
  });

  it("respects an explicit schemaVersion and deliveryPolicy", () => {
    const definition = defineTopic({
      name: "email.send.requested.v2",
      channel: PubSubChannel.Email,
      deliveryPolicy: DeliveryPolicy.Handled,
      schema: z.object({ outboxId: z.uuid() }),
      schemaVersion: 7,
    });

    expect(definition.schemaVersion).toBe(7);
    expect(definition.deliveryPolicy).toBe(DeliveryPolicy.Handled);
  });
});
