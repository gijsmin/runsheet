import { expect, expectTypeOf, it } from "vitest";
import { DomainEventKind } from "./constants";
import {
  domainEventInputSchema,
  domainEventPayloadSchemaByKind,
  parseDomainEventInput,
  parsePersistedDomainEvent,
} from "./schemas";
import type { DomainEventInput, PersistedDomainEvent } from "./types";

const WORKSPACE_ID = "9f49e12c-0fbf-4999-a2a3-2db41f928818";
const EVENT_ID = "3d9c01a1-4674-46f1-91d8-86d50414cd84";
const ATTENDEE_ID = "7a33d075-9d26-4f37-a2d7-5e5e599f1fc9";

it("parses a discriminated domain event input by kind", () => {
  const parsed = domainEventInputSchema.parse({
    workspaceId: WORKSPACE_ID,
    kind: DomainEventKind.EventUpdated,
    payload: { eventId: EVENT_ID },
  });

  expect(parsed).toEqual({
    workspaceId: WORKSPACE_ID,
    kind: DomainEventKind.EventUpdated,
    payload: { eventId: EVENT_ID },
  });
});

it("rejects a payload that does not match the event kind", () => {
  const result = domainEventInputSchema.safeParse({
    workspaceId: WORKSPACE_ID,
    kind: DomainEventKind.AttendeeUpdated,
    payload: { eventId: EVENT_ID },
  });

  expect(result.success).toBe(false);
});

it("exposes per-kind payload schemas for worker dispatch", () => {
  const payload = domainEventPayloadSchemaByKind[
    DomainEventKind.AttendeeUpdated
  ].parse({
    eventId: EVENT_ID,
    attendeeId: ATTENDEE_ID,
  });

  expect(payload).toEqual({ eventId: EVENT_ID, attendeeId: ATTENDEE_ID });
});

it("keeps parsed event inputs aligned with the public DomainEventInput type", () => {
  const parsed = parseDomainEventInput({
    workspaceId: WORKSPACE_ID,
    kind: DomainEventKind.SystemTest,
    payload: { message: "ok" },
    occurredAt: new Date("2026-05-21T10:00:00.000Z"),
  });

  expectTypeOf(parsed).toEqualTypeOf<DomainEventInput>();
  expect(parsed.payload).toEqual({ message: "ok" });
});

it("parses persisted rows before worker dispatch", () => {
  const persisted = parsePersistedDomainEvent({
    id: "8f65f8d8-28fe-4f46-8b43-befab1937c22",
    workspaceId: WORKSPACE_ID,
    kind: DomainEventKind.WorkspaceActivityCreated,
    payload: { activityId: "478f67f5-b3bb-4595-8e31-02327e61c2f9" },
    occurredAt: new Date("2026-05-21T10:00:00.000Z"),
    publishedAt: null,
    attempts: 0,
    lastError: null,
  });

  expectTypeOf(persisted).toEqualTypeOf<PersistedDomainEvent>();
  expect(persisted.kind).toBe(DomainEventKind.WorkspaceActivityCreated);
});

it("rejects input events that include unknown payload fields", () => {
  const result = domainEventInputSchema.safeParse({
    workspaceId: WORKSPACE_ID,
    kind: DomainEventKind.EventUpdated,
    payload: { eventId: EVENT_ID, futureField: "added-later" },
  });

  expect(result.success).toBe(false);
});

it("accepts persisted events with unknown payload fields for forward compatibility", () => {
  const persisted = parsePersistedDomainEvent({
    id: "5b9a2f3e-4d3c-4f4a-8b6e-9c2a4b1d3e7f",
    workspaceId: WORKSPACE_ID,
    kind: DomainEventKind.EventUpdated,
    payload: { eventId: EVENT_ID, futureField: "added-later" },
    occurredAt: new Date("2026-05-21T10:00:00.000Z"),
    publishedAt: null,
    attempts: 0,
    lastError: null,
  });

  expect(persisted.kind).toBe(DomainEventKind.EventUpdated);
  expect(persisted.payload).toMatchObject({
    eventId: EVENT_ID,
    futureField: "added-later",
  });
});
