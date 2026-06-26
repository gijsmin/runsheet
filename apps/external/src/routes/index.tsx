import { createFileRoute } from "@tanstack/react-router";
import { ExternalStateScreen } from "@/components/external-state-page";

/**
 * Bare index. The external app is reached through personal links (e.g.
 * `/b/:accessKey`); a direct visit to `/` gets a neutral, non-enumerating
 * notice rather than an error.
 */
export const Route = createFileRoute("/")({
  component: ExternalIndex,
});

function ExternalIndex() {
  return (
    <ExternalStateScreen
      title="Open your personal link"
      body="Use the link you were sent to view your briefing."
    />
  );
}
