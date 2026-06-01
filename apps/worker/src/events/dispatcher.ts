import type { PersistedDomainEvent } from "@runsheet/events";

export type DomainEventSubscriber = (
  event: PersistedDomainEvent,
) => Promise<void>;

export type DomainEventDispatcher = {
  dispatch: (event: PersistedDomainEvent) => Promise<void>;
};

// Dispatch runs outside the claim transaction; subscribers must be idempotent.
export const createDomainEventDispatcher = (
  subscribers: ReadonlyArray<DomainEventSubscriber>,
): DomainEventDispatcher => ({
  dispatch: async (event) => {
    for (const subscriber of subscribers) {
      await subscriber(event);
    }
  },
});
