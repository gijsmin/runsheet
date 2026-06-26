import { createFileRoute } from "@tanstack/react-router";
import { Link2 } from "lucide-react";
import {
  ExternalStateIconTile,
  ExternalStateScreen,
} from "@/components/external-state-page";

/**
 * Bare index. The external app is reached through personal links (briefing now;
 * forms / orders / partner portals later); a direct visit to `/` gets a neutral,
 * surface-agnostic notice rather than an error — and reveals nothing about valid
 * surfaces. Copy stays generic ("your page", not "your briefing") because `/` is
 * shared across every surface.
 */
export const Route = createFileRoute("/")({
  component: ExternalIndex,
});

function ExternalIndex() {
  return (
    <ExternalStateScreen
      media={<ExternalStateIconTile Icon={Link2} />}
      title="Open your personal link"
      body="Use the personal link you were sent to open your page."
    />
  );
}
