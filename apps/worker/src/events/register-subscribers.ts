import {
  createDomainEventDispatcher,
  type DomainEventDispatcher,
} from "./dispatcher";
import { noopSubscriber } from "./subscribers/noop.subscriber";

export const buildDispatcher = (): DomainEventDispatcher =>
  createDomainEventDispatcher([noopSubscriber]);
