import { describe, expect, it } from "vitest";
import { PubSubChannel } from "../constants";
import { RUNSHEET_STREAM_PREFIX, streamNameForChannel } from "./stream-names";

describe("streamNameForChannel", () => {
  it("derives a stream key from the channel", () => {
    expect(streamNameForChannel(PubSubChannel.Email)).toBe(
      "runsheet:stream:email",
    );
    expect(streamNameForChannel(PubSubChannel.WorkspaceEvents)).toBe(
      "runsheet:stream:workspace-events",
    );
  });

  it("always uses the shared prefix", () => {
    for (const channel of Object.values(PubSubChannel)) {
      expect(
        streamNameForChannel(channel).startsWith(`${RUNSHEET_STREAM_PREFIX}:`),
      ).toBe(true);
    }
  });
});
