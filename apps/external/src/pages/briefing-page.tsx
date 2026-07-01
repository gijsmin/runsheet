import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useQuery } from "@tanstack/react-query";
import {
  ExternalStatePage,
  ExternalStateScreen,
} from "@/components/external-state-page";
import { TemplateRenderer } from "@/components/template-renderer";
import { briefingQueryOptions } from "@/lib/queries/briefing";
import { briefingErrorVariant } from "./briefing-states";

export const BriefingPage = ({ accessKey }: { accessKey: string }) => {
  const query = useQuery(briefingQueryOptions(accessKey));
  const outcome = query.data;

  if (query.isPending || !outcome) {
    return (
      <ExternalStateScreen
        media={<Spinner className="size-6 text-muted-foreground" />}
        title="Loading your briefing…"
      />
    );
  }

  if (outcome.state === "ok") {
    return <TemplateRenderer model={outcome.model} />;
  }

  return <ExternalStatePage variant={briefingErrorVariant(outcome.state)} />;
};
