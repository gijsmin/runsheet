import { createFileRoute } from "@tanstack/react-router";
import { BriefingPage } from "@/pages/briefing-page";

/**
 * Personal briefing link. The `accessKey` path param is read from the URL and
 * passed to `BriefingPage`. The key stays in the visible URL (no scrub, no
 * redirect) and never reaches the API in the path/query — only in the resolve
 * POST body.
 */
export const Route = createFileRoute("/b/$accessKey")({
  component: BriefingRoute,
});

function BriefingRoute() {
  const { accessKey } = Route.useParams();
  return <BriefingPage accessKey={accessKey} />;
}
