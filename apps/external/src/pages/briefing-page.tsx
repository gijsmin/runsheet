import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { BriefingRenderer } from "@/components/briefing-renderer";
import { ExternalStatePage } from "@/components/external-state-page";
import { captureAccessKey, scrubAccessKeyFromUrl } from "@/lib/access-key";
import { briefingQueryOptions } from "@/lib/queries/briefing";
import { briefingStateView } from "./briefing-states";

/** The key-free path the briefing access key is scrubbed to (OQ-C clean URL). */
const BRIEFING_SCRUBBED_PATH = "/b";

/**
 * The `/b/:accessKey` page. Captures the access key into memory once, scrubs it
 * from the URL on mount (so it can't leak via the address bar / history / referer
 * — and is never written to storage), then resolves the briefing via TanStack
 * Query with the key sent only in the POST body. Renders loading → the briefing
 * renderer (`ok`) or a generic external state page (`no_template` /
 * `rate_limited` / `unavailable`).
 */
export const BriefingPage = ({ accessKey }: { accessKey: string }) => {
  // Capture once so a re-render (after the scrub removes the route param) can't
  // resurface an undefined key.
  const [key] = useState(() => captureAccessKey(accessKey));

  useEffect(() => {
    scrubAccessKeyFromUrl(BRIEFING_SCRUBBED_PATH);
  }, []);

  const query = useQuery(briefingQueryOptions(key));
  const outcome = query.data;

  // Pending (or the impossible no-data case) → loading screen.
  if (query.isPending || !outcome) {
    return (
      <ExternalStatePage
        title={briefingStateView("loading").title}
        icon={<Spinner className="size-6 text-muted-foreground" />}
      />
    );
  }

  if (outcome.state === "ok") {
    return <BriefingRenderer model={outcome.model} />;
  }

  const view = briefingStateView(outcome.state);
  return <ExternalStatePage title={view.title} body={view.body} />;
};
