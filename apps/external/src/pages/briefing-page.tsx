import { TemplateRenderer } from "@runsheet/template-renderer/react";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useQuery } from "@tanstack/react-query";
import { ExternalStatePage } from "@/components/external-state-page";
import { useExternalPageBackground } from "@/hooks/use-external-page-background";
import { briefingQueryOptions } from "@/lib/queries/briefing";
import { briefingErrorVariant } from "./briefing-states";

export const BriefingPage = ({ accessKey }: { accessKey: string }) => {
  const { data: outcome } = useQuery(briefingQueryOptions(accessKey));
  const pageBackground =
    outcome?.state === "ok" ? outcome.model.style.pageBackground : null;
  useExternalPageBackground(pageBackground);

  if (!outcome) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#f3f3f4]">
        <Spinner className="size-6 text-muted-foreground" />
      </main>
    );
  }

  if (outcome.state === "ok") {
    return <TemplateRenderer model={outcome.model} />;
  }

  return <ExternalStatePage variant={briefingErrorVariant(outcome.state)} />;
};
