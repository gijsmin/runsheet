---
"@runsheet/pubsub": patch
---

Attach an `error` listener to every Valkey connection. An unhandled `error` event on an ioredis client throws (Node EventEmitter semantics), which would crash the worker if Valkey is momentarily unavailable (e.g. at startup before the container is up). The connection now logs and keeps reconnecting via its retry strategy; command callers still receive and handle their own rejections.
