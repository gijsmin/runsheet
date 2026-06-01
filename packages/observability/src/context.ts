import { AsyncLocalStorage } from "node:async_hooks";
import type { Logger } from "pino";

export const context = {
  store: new AsyncLocalStorage<Map<string, Logger>>(),
  enabled: false,
};
