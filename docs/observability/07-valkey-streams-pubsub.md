# Valkey Streams and Pub/Sub

[Found] `@runsheet/pubsub` owns the Valkey provider. The API publishes work and
the worker consumes Valkey stream deliveries.

## Target Metrics

[Rec] Add custom metrics in a later backend phase for:

- Jobs processed.
- Jobs failed.
- Jobs dropped.
- Handler duration.
- Worker heartbeat.
- Outbox backlog.
- Oldest queued age.
- Stream length.
- Consumer-group pending count.
- Oldest pending age.
- Publish failures.
- Subscriber reconnects.

## Tracing

[Rec] Worker handlers should use a package-owned `withJobSpan` helper in a later
phase. API-to-worker trace links should use W3C `traceparent` in the pubsub
envelope without recording payload bodies or PII.

## Privacy

[Rec] Metrics and spans must not include message payloads, attendee details,
emails, tokens, invite links, or briefing access keys.

## Collector Limits

[Assumption] Collector Valkey receiver metrics may cover basic process or Redis
stats. Stream health still needs app-level metrics because stream lag and
pending age are Runsheet-specific operator signals.
