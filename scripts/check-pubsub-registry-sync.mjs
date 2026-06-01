#!/usr/bin/env node
// Keeps the @runsheet/pubsub registry, the worker handler map, and the Terraform Pub/Sub
// topics/subscriptions in sync. Plain Node, no deps (the repo requires Node >=24).
//
// Topic model: one GCP topic per coarse CHANNEL; events ride on a channel and the worker
// dispatches per-event from the envelope. This guard FAILS (exit 1) if:
//   - a registry topic's channel is not a known PubSubChannel
//   - a used channel has no Terraform topic, or a Terraform topic isn't a known channel
//   - deliveryPolicy=Handled but no worker handler (or a handler whose topic isn't Handled)
//   - a channel carrying a Handled event has no push subscription (or vice versa)
//
// It reads source as text (no transpile) but keys off the field ORDER in registry.ts
// (name, channel, deliveryPolicy) and fails loudly if a topic can't be parsed.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const errors = [];

// 1) Known channels: the PubSubChannel enum (member name -> value).
const channelByMember = new Map();
const channelBlock = read("packages/pubsub/src/constants.ts").match(
  /export const PubSubChannel = \{([\s\S]*?)\} as const;/,
);
if (!channelBlock) {
  errors.push("packages/pubsub/src/constants.ts: PubSubChannel enum not found");
}
for (const m of (channelBlock?.[1] ?? "").matchAll(/(\w+):\s*"([^"]+)"/g)) {
  channelByMember.set(m[1], m[2]);
}
const knownChannels = new Set(channelByMember.values());

// 2) Registry topics: key, channel value, deliveryPolicy (relies on field order).
const registrySrc = read("packages/pubsub/src/registry.ts");
const defineCount = (registrySrc.match(/defineTopic\(\{/g) ?? []).length;
const topics = [];
const topicRe =
  /(\w+):\s*defineTopic\(\{\s*name:\s*"([^"]+)",\s*channel:\s*PubSubChannel\.(\w+),\s*deliveryPolicy:\s*DeliveryPolicy\.(\w+),/g;
for (const m of registrySrc.matchAll(topicRe)) {
  const [, key, name, channelMember, policy] = m;
  const channel = channelByMember.get(channelMember);
  if (!channel) {
    errors.push(`registry.ts: topic ${key} uses unknown PubSubChannel.${channelMember}`);
  }
  topics.push({ key, name, channel, policy });
}
if (topics.length !== defineCount) {
  errors.push(
    `registry.ts: parsed ${topics.length} of ${defineCount} topics — every topic must list fields in order: name, channel, deliveryPolicy.`,
  );
}

// 3) Worker handler keys.
const handlerKeys = new Set();
const handlersSrc = read("apps/worker/src/handlers/index.ts");
const handlerBlock =
  handlersSrc.match(
    /createPubSubHandlers[\s\S]*?\):\s*PubSubHandlers\s*=>\s*\(\{([\s\S]*?)\}\);/,
  ) ?? handlersSrc.match(/pubsubHandlers[^=]*=\s*\{([\s\S]*?)\};/);
for (const m of (handlerBlock?.[1] ?? "").matchAll(/(\w+):/g)) {
  handlerKeys.add(m[1]);
}

// 4) Terraform topics (dev is the canonical env; prd mirrors it).
const tfTopics = new Set();
const topicsBlock = read("infra/live/dev/pubsub/terragrunt.hcl").match(
  /topics\s*=\s*\{([\s\S]*?)\n\s*\}/,
);
for (const m of (topicsBlock?.[1] ?? "").matchAll(/"([^"]+)"\s*=/g)) {
  tfTopics.add(m[1]);
}

// 5) Channels that have a push subscription (topic_id reference, minus the DLQ).
const subscribedChannels = new Set();
for (const m of read(
  "infra/live/dev/pubsub-worker-subscriptions/terragrunt.hcl",
).matchAll(/topic_ids\["([^"]+)"\]/g)) {
  subscribedChannels.add(m[1]);
}
subscribedChannels.delete("dead-letter");

// --- Cross-checks ---
const usedChannels = new Set(topics.map((t) => t.channel).filter(Boolean));
for (const ch of usedChannels) {
  if (!tfTopics.has(ch)) {
    errors.push(`channel "${ch}" is used by the registry but has no Terraform topic (dev/pubsub)`);
  }
}
for (const t of tfTopics) {
  if (t !== "dead-letter" && !knownChannels.has(t)) {
    errors.push(`Terraform topic "${t}" is not a known PubSubChannel`);
  }
}
for (const t of topics) {
  const hasHandler = handlerKeys.has(t.key);
  if (t.policy === "Handled" && !hasHandler) {
    errors.push(`topic ${t.key} is deliveryPolicy=Handled but has no worker handler`);
  }
  if (hasHandler && t.policy !== "Handled") {
    errors.push(`topic ${t.key} has a worker handler but deliveryPolicy=${t.policy} (expected Handled)`);
  }
}
const handledChannels = new Set(
  topics.filter((t) => t.policy === "Handled").map((t) => t.channel),
);
for (const ch of handledChannels) {
  if (!subscribedChannels.has(ch)) {
    errors.push(`channel "${ch}" carries a Handled event but has no push subscription`);
  }
}
for (const ch of subscribedChannels) {
  if (!handledChannels.has(ch)) {
    errors.push(`a push subscription targets channel "${ch}" but no Handled event rides on it`);
  }
}

if (errors.length > 0) {
  console.error("pubsub registry ↔ Terraform sync FAILED:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `pubsub sync OK: ${topics.length} topics across ${usedChannels.size} channel(s), ` +
    `${handlerKeys.size} handler(s), ${tfTopics.size} TF topic(s), ${subscribedChannels.size} subscription channel(s).`,
);
