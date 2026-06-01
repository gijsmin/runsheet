import { createDomainEventsRepository, type Tx } from "@runsheet/database";
import { parseDomainEventInput } from "./schemas";
import type { DomainEventInput, DomainEventKind } from "./types";

/**
 * Inserts a domain event row inside the caller's transaction. The worker relay
 * owns fanout; this helper only persists the durable event.
 */
export const publishDomainEvent = async <K extends DomainEventKind>(
  tx: Tx,
  event: DomainEventInput<K>,
): Promise<string> => {
  const parsed = parseDomainEventInput(event);
  const repo = createDomainEventsRepository(tx);
  return repo.insert({
    workspaceId: parsed.workspaceId,
    kind: parsed.kind,
    payload: parsed.payload,
    ...(parsed.occurredAt ? { occurredAt: parsed.occurredAt } : {}),
  });
};
