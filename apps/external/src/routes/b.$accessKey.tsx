import { createFileRoute } from "@tanstack/react-router";
import { BriefingLanding } from "@/modules/briefing/briefing-landing";

/**
 * Personal briefing link. The `accessKey` path param is read once, then scrubbed
 * from the URL by the landing component (see `BriefingLanding`). The key never
 * reaches the API in the path/query — only in the resolve POST body.
 */
export const Route = createFileRoute("/b/$accessKey")({
  component: BriefingRoute,
});

function BriefingRoute() {
  const { accessKey } = Route.useParams();
  return <BriefingLanding accessKey={accessKey} />;
}
