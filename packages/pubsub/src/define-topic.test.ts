import { describe, expect, it } from "vitest";
import { z } from "zod";
import { DeliveryPolicy, PubSubChannel, TopicKind } from "./constants";
import { defineTopic } from "./define-topic";

describe("defineTopic", () => {
  it("preserves name, channel, schema reference, kind, and description", () => {
    const schema = z.object({ workspaceId: z.uuid() });
    const definition = defineTopic({
      name: "workspace.member.invited.v1",
      channel: PubSubChannel.WorkspaceEvents,
      schema,
      kind: TopicKind.Event,
      description: "A workspace invitation was created.",
    });

    expect(definition.name).toBe("workspace.member.invited.v1");
    expect(definition.channel).toBe(PubSubChannel.WorkspaceEvents);
    expect(definition.schema).toBe(schema);
    expect(definition.kind).toBe(TopicKind.Event);
    expect(definition.description).toBe("A workspace invitation was created.");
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

  it("omits absent optional metadata keys", () => {
    const definition = defineTopic({
      name: "email.send.requested.v1",
      channel: PubSubChannel.Email,
      schema: z.object({ outboxId: z.uuid() }),
    });

    expect("description" in definition).toBe(false);
    expect("kind" in definition).toBe(false);
  });
});
