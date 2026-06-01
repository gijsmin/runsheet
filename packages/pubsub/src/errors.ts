/**
 * Package-specific errors. They preserve useful context (topic, provider,
 * decode reason, validation issues) without leaking provider-specific objects.
 */

/** Base error for all `@runsheet/pubsub` failures. */
export class PubSubError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "PubSubError";
    Object.setPrototypeOf(this, PubSubError.prototype);
  }
}

export type PubSubValidationErrorArgs = {
  topicKey: string;
  topicName: string;
  /** Plain (serializable) Zod issues — never a provider object. */
  issues: readonly unknown[];
  message?: string;
  cause?: unknown;
};

/** Thrown when a payload fails validation against its registered topic schema. */
export class PubSubValidationError extends PubSubError {
  readonly topicKey: string;
  readonly topicName: string;
  readonly issues: readonly unknown[];

  constructor(args: PubSubValidationErrorArgs) {
    super(args.message ?? `Invalid payload for topic "${args.topicName}"`, {
      ...(args.cause !== undefined ? { cause: args.cause } : {}),
    });
    this.name = "PubSubValidationError";
    this.topicKey = args.topicKey;
    this.topicName = args.topicName;
    this.issues = args.issues;
    Object.setPrototypeOf(this, PubSubValidationError.prototype);
  }
}

/** Thrown when a topic key or topic name is not present in the registry. */
export class UnknownPubSubTopicError extends PubSubError {
  /** The offending topic key or topic name. */
  readonly topic: string;

  constructor(topic: string) {
    super(`Unknown pub/sub topic: "${topic}"`);
    this.name = "UnknownPubSubTopicError";
    this.topic = topic;
    Object.setPrototypeOf(this, UnknownPubSubTopicError.prototype);
  }
}

/** Thrown by `createPublisher` for a provider it does not support. */
export class UnsupportedPubSubProviderError extends PubSubError {
  readonly provider: string;

  constructor(provider: string) {
    super(`Unsupported pub/sub provider: "${provider}"`);
    this.name = "UnsupportedPubSubProviderError";
    this.provider = provider;
    Object.setPrototypeOf(this, UnsupportedPubSubProviderError.prototype);
  }
}

/** Thrown when a raw message cannot be parsed into a valid envelope. */
export class PubSubDecodeError extends PubSubError {
  readonly reason: string;

  constructor(reason: string, options?: ErrorOptions) {
    super(`Failed to decode pub/sub message: ${reason}`, options);
    this.name = "PubSubDecodeError";
    this.reason = reason;
    Object.setPrototypeOf(this, PubSubDecodeError.prototype);
  }
}
