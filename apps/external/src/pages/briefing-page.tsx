import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { TemplateRenderer } from "@runsheet/template-renderer/react";
import { useQuery } from "@tanstack/react-query";
import {
  ExternalStatePage,
  ExternalStateScreen,
} from "@/components/external-state-page";
import { briefingQueryOptions } from "@/lib/queries/briefing";
import { briefingErrorVariant } from "./briefing-states";

export const BriefingPage = ({ accessKey }: { accessKey: string }) => {
  const { data: outcome } = useQuery(briefingQueryOptions(accessKey));

  if (!outcome) {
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
