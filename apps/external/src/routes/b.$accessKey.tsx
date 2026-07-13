import { createFileRoute } from "@tanstack/react-router";
import { BriefingPage } from "@/pages/briefing-page";

export const Route = createFileRoute("/b/$accessKey")({
  component: BriefingRoute,
});

function BriefingRoute() {
  const { accessKey }: { accessKey: string } = Route.useParams();
  return <BriefingPage accessKey={accessKey} />;
}
