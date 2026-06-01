import type { PersistedDomainEvent } from "@runsheet/events";
import { logger } from "@runsheet/observability";

export const noopSubscriber = async (
  event: PersistedDomainEvent,
): Promise<void> => {
  logger.info({
    eventId: event.id,
    kind: event.kind,
    msg: "Domain event observed",
  });
};
