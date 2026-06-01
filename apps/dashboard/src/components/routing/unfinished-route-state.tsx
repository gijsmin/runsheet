import { Badge } from "@runsheet/ui/components/ui/badge";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@runsheet/ui/components/ui/empty";
import type { LucideIcon } from "lucide-react";
import { ArrowLeftIcon } from "lucide-react";
import { ButtonLink } from "@/components/routing/button-link";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";

type UnfinishedRouteStateProps = {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
  workspaceSlug: string;
  backLabel: string;
};

/** Workspace-shell state for planned routes that are intentionally unfinished. */
export const UnfinishedRouteState = ({
  eyebrow,
  title,
  description,
  icon: Icon,
  workspaceSlug,
  backLabel,
}: UnfinishedRouteStateProps) => (
  <section className="flex min-h-[calc(100svh-9rem)] items-center justify-center">
    <Empty className="max-w-xl border border-border bg-background p-8">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-12">
          <Icon aria-hidden="true" />
        </EmptyMedia>
        <Badge variant="outline">{eyebrow}</Badge>
        <EmptyTitle>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
        </EmptyTitle>
        <EmptyDescription className="text-sm leading-body text-text-2">
          {description}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink
          to="/$workspaceSlug/events"
          params={{ workspaceSlug }}
          search={DEFAULT_EVENT_LIST_SEARCH}
          variant="outline"
          size="sm"
        >
          <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
          {backLabel}
        </ButtonLink>
      </EmptyContent>
    </Empty>
  </section>
);
