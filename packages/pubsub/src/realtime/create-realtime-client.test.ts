import { describe, expect, it } from "vitest";
import { ValkeyRealtimeClient } from "../providers/valkey/valkey-realtime-client";
import { createRealtimeClient } from "./create-realtime-client";
import { LocalRealtimeClient } from "./local-realtime-client";

describe("createRealtimeClient", () => {
  it("returns a local client for the in-memory provider", () => {
    expect(createRealtimeClient({ provider: "in-memory" })).toBeInstanceOf(
      LocalRealtimeClient,
    );
  });

  it("returns a Valkey client without opening a connection", () => {
    // lazyConnect means construction never dials Valkey, so this needs no server.
    const client = createRealtimeClient({
      provider: "valkey",
      valkey: { url: "redis://127.0.0.1:6379" },
    });

    expect(client).toBeInstanceOf(ValkeyRealtimeClient);
  });
});
