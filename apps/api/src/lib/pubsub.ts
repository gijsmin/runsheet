import { createPublisher } from "@runsheet/pubsub";
import { env } from "@/app/config";

/**
 * Process-level publisher singleton. In dev/test (no Valkey configured) this is an
 * in-memory publisher, so publishing is a safe no-op locally; deployed envs use Valkey.
 */
export const pubsub = createPublisher(env.events);
