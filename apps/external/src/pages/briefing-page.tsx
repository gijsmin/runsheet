import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  ExternalStatePage,
  ExternalStateScreen,
} from "@/components/external-state-page";
import { TemplateRenderer } from "@/components/template-renderer";
import { scrubAccessKeyFromUrl } from "@/lib/access-key";
import { briefingQueryOptions } from "@/lib/queries/briefing";
import { briefingErrorVariant } from "./briefing-states";

/** The key-free path the briefing access key is scrubbed to (OQ-C clean URL). */
const BRIEFING_SCRUBBED_PATH = "/b";

/** Loading copy (the pending state isn't an error variant). */
const LOADING_TITLE = "Loading your briefing…";

/**
 * The `/b/:accessKey` page. Captures the access key into memory once, scrubs it
 * from the URL on mount (so it can't leak via the address bar / history / referer
 * — and is never written to storage), then resolves the briefing via TanStack
 * Query with the key sent only in the POST body. Renders loading → the template
 * renderer (`ok`) or a generic external state page (`no_template` /
 * `rate_limited` / `unavailable`).
 */
export const BriefingPage = ({ accessKey }: { accessKey: string }) => {
  // Capture once so a re-render (after the scrub removes the route param) can't
  // resurface an undefined key.
  const [key] = useState(() => accessKey);

  useEffect(() => {
    scrubAccessKeyFromUrl(BRIEFING_SCRUBBED_PATH);
  }, []);

  const query = useQuery(briefingQueryOptions(key));
  const outcome = query.data;

  // Pending (or the impossible no-data case) → loading screen.
  if (query.isPending || !outcome) {
    return (
      <ExternalStateScreen
        media={<Spinner className="size-6 text-muted-foreground" />}
        title={LOADING_TITLE}
      />
    );
  }

  if (outcome.state === "ok") {
    return <TemplateRenderer model={outcome.model} />;
  }

  return <ExternalStatePage variant={briefingErrorVariant(outcome.state)} />;
};
