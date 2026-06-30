#!/usr/bin/env node
// Keeps the @runsheet/pubsub registry and the worker handler map in sync. Valkey streams
// are created on demand (one stream per coarse CHANNEL), so there is no external topic or
// subscription provisioning to cross-check — this guard validates the source of truth only.
// Plain Node, no deps (the repo requires Node >=24).
//
// Topic model: one Valkey stream per coarse CHANNEL; events ride on a channel and the worker
// dispatches per-event from the envelope. This guard FAILS (exit 1) if:
//   - a registry topic's channel is not a known PubSubChannel
//   - deliveryPolicy=Handled but no worker handler (or a handler whose topic isn't Handled)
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

// --- Cross-checks ---
const usedChannels = new Set(topics.map((t) => t.channel).filter(Boolean));
for (const t of topics) {
  const hasHandler = handlerKeys.has(t.key);
  if (t.policy === "Handled" && !hasHandler) {
    errors.push(`topic ${t.key} is deliveryPolicy=Handled but has no worker handler`);
  }
  if (hasHandler && t.policy !== "Handled") {
    errors.push(`topic ${t.key} has a worker handler but deliveryPolicy=${t.policy} (expected Handled)`);
  }
}

if (errors.length > 0) {
  console.error("pubsub registry ↔ worker sync FAILED:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `pubsub sync OK: ${topics.length} topics across ${usedChannels.size} channel(s), ` +
    `${handlerKeys.size} handler(s).`,
);
