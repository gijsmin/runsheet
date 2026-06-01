import type { z } from "@runsheet/validation";
import type { DomainEventKind as DomainEventKindValue } from "./constants";
import type {
  domainEventInputSchema,
  domainEventPayloadSchemaByKind,
  persistedDomainEventSchema,
} from "./schemas";

export type DomainEventKind =
  (typeof DomainEventKindValue)[keyof typeof DomainEventKindValue];

type DomainEventPayloadSchemaByKind = typeof domainEventPayloadSchemaByKind;

export type DomainEventPayloadByKind = {
  [K in keyof DomainEventPayloadSchemaByKind]: z.infer<
    DomainEventPayloadSchemaByKind[K]
  >;
};

export type DomainEventInput<K extends DomainEventKind = DomainEventKind> =
  Extract<z.infer<typeof domainEventInputSchema>, { kind: K }>;

export type PersistedDomainEvent<K extends DomainEventKind = DomainEventKind> =
  Extract<z.infer<typeof persistedDomainEventSchema>, { kind: K }>;
