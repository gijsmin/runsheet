import { BriefingRenderer } from "@/components/briefing-renderer";
import { useEffect, useReducer } from "react";
import { resolveBriefing } from "./briefing-api";
import {
  briefingReducer,
  initialBriefingState,
  SCRUBBED_BRIEFING_PATH,
} from "./briefing-state";
import {
  BriefingLoading,
  BriefingNotPublished,
  BriefingRateLimited,
  BriefingUnavailable,
} from "./briefing-states";

/**
 * The `/b/:accessKey` landing. On mount it captures the access key into memory,
 * immediately scrubs it from the URL (`history.replaceState` → `/b`, keeping the
 * route mounted), and resolves the briefing by sending the key only in the POST
 * body. The key is never written to `localStorage`/`sessionStorage`. Renders
 * loading → ok (the shared renderer) / unavailable / no_template / rate-limited.
 */
export const BriefingLanding = ({ accessKey }: { accessKey: string }) => {
  const [state, dispatch] = useReducer(briefingReducer, initialBriefingState);

  useEffect(() => {
    // Hold the key in memory, then drop it from the address bar / history before
    // the first response so it can't leak via the URL or a referer. Raw
    // replaceState (not router navigation) keeps this route mounted while the
    // visible path becomes key-free.
    const key = accessKey;
    if (typeof window !== "undefined") {
      window.history.replaceState(
        window.history.state,
        "",
        SCRUBBED_BRIEFING_PATH,
      );
    }

    const controller = new AbortController();
    void resolveBriefing(key, { signal: controller.signal }).then((result) => {
      // StrictMode runs effects twice (setup → cleanup → setup); the aborted
      // first run must not dispatch a stale result over the live one.
      if (!controller.signal.aborted) {
        dispatch({ type: "resolved", result });
      }
    });
    return () => controller.abort();
  }, [accessKey]);

  switch (state.status) {
    case "ok":
      return <BriefingRenderer model={state.model} />;
    case "no_template":
      return <BriefingNotPublished />;
    case "rate_limited":
      return <BriefingRateLimited />;
    case "unavailable":
      return <BriefingUnavailable />;
    default:
      return <BriefingLoading />;
  }
};
