import { createFileRoute } from "@tanstack/react-router";
import { Link2 } from "lucide-react";
import {
  ExternalStateIconTile,
  ExternalStateScreen,
} from "@/components/external-state-page";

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
