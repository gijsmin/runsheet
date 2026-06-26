import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useQuery } from "@tanstack/react-query";
import {
  ExternalStatePage,
  ExternalStateScreen,
} from "@/components/external-state-page";
import { TemplateRenderer } from "@/components/template-renderer";
import { briefingQueryOptions } from "@/lib/queries/briefing";
import { briefingErrorVariant } from "./briefing-states";

/** Loading copy (the pending state isn't an error variant). */
const LOADING_TITLE = "Loading your briefing…";

/**
 * The `/b/:accessKey` page. Reads the access key from the route param and
 * resolves the briefing via TanStack Query with the key sent to the API only in
 * the POST body. The key stays in the visible URL — it is never scrubbed or
 * redirected away, for valid and invalid keys alike (`index.html`'s
 * `no-referrer` + `noindex` keep the key URL out of Referer headers and search
 * indexes). Renders loading → the template renderer (`ok`) or a generic external
 * state page (`no_template` / `rate_limited` / `unavailable`).
 */
export const BriefingPage = ({ accessKey }: { accessKey: string }) => {
  const query = useQuery(briefingQueryOptions(accessKey));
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
