import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row/types";
import type { ActivityDetailItem } from "@/modules/workspaces/activity/lib/activity-model";
import { activityDetailKey } from "@/modules/workspaces/activity/lib/activity-row-display";
import { DEFAULT_MEMBER_LIST_FILTERS } from "@/modules/workspaces/members/lib/member-list-filtering";

export const ActivityDetailList = ({
  actor,
  actorLabel,
  details,
  workspaceSlug,
}: {
  actor: ActorOption | undefined;
  actorLabel: string | null;
  details: readonly ActivityDetailItem[];
  workspaceSlug: string;
}) => (
  <>
    {details.map((detail, index) => (
      <DetailFragment
        key={activityDetailKey(detail, index)}
        actor={actor}
        actorLabel={actorLabel}
        detail={detail}
        first={index === 0}
        workspaceSlug={workspaceSlug}
      />
    ))}
  </>
);

const DetailFragment = ({
  actor,
  actorLabel,
  detail,
  first,
  workspaceSlug,
}: {
  actor: ActorOption | undefined;
  actorLabel: string | null;
  detail: ActivityDetailItem;
  first: boolean;
  workspaceSlug: string;
}) => (
  <>
    {!first ? <span className="text-text-4">{"\u00b7"}</span> : null}
    {detail.kind === "text" && detail.label === actorLabel ? (
      <ActorLabel
        actor={actor}
        actorLabel={actorLabel}
        workspaceSlug={workspaceSlug}
      />
    ) : (
      <ActivityDetailItemView detail={detail} />
    )}
  </>
);

const ActivityDetailItemView = ({ detail }: { detail: ActivityDetailItem }) => {
  if (detail.kind === "transition") {
    return (
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <span className="line-through decoration-text-4">{detail.from}</span>
        <span className="text-text-4">{"\u2192"}</span>
        <span>{detail.to}</span>
      </span>
    );
  }
  if (detail.kind === "permission") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-or",
          detail.tone === "added"
            ? "bg-status-green-soft text-status-green-fg"
            : "bg-status-red-soft text-status-red-fg",
        )}
      >
        {detail.tone === "added" ? "+ " : "\u2212 "}
        {detail.label}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "min-w-0 truncate",
        detail.tone === "muted" ? "text-text-4" : "text-text-3",
      )}
    >
      {detail.label}
    </span>
  );
};

const ActorLabel = ({
  actor,
  actorLabel,
  workspaceSlug,
}: {
  actor: ActorOption | undefined;
  actorLabel: string | null;
  workspaceSlug: string;
}) => {
  const t = useTranslation();
  if (actor?.membershipId) {
    return (
      <Link
        to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: actor.membershipId,
          drawerDetailSegment: undefined,
          drawerTabSegment: undefined,
        }}
        search={DEFAULT_MEMBER_LIST_FILTERS}
        className="min-w-0 truncate text-text-2 hover:text-foreground hover:underline"
        onClick={(event) => event.stopPropagation()}
      >
        {actor.label}
      </Link>
    );
  }
  return (
    <span className="min-w-0 truncate">
      {actorLabel ?? t("activity.actor.system")}
    </span>
  );
};
