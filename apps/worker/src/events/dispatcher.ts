import type { PersistedDomainEvent } from "@runsheet/events";

/** Dispatches one persisted domain event to the worker's local subscribers. */
export type DomainEventDispatcher = {
  dispatch: (event: PersistedDomainEvent) => Promise<void>;
};
