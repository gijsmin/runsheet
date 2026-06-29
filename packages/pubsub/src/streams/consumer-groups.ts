/**
 * Consumer group the worker fleet reads every stream under. A single group gives
 * competing-consumer semantics — each message is delivered to exactly one replica —
 * while the consumer NAME (hostname/pid) distinguishes replicas within the group.
 *
 * Group names never leak outside `@runsheet/pubsub`.
 */
export const WORKER_CONSUMER_GROUP = "runsheet-worker";
