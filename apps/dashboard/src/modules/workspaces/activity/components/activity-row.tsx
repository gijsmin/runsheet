import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import {
  ActivityIcon,
  CalendarPlusIcon,
  FileTextIcon,
  KeyIcon,
  Link2Icon,
  Link2OffIcon,
  MailIcon,
  MailXIcon,
  PencilIcon,
  RotateCcwIcon,
  ShieldIcon,
  ShieldOffIcon,
  TagIcon,
  Trash2Icon,
  UserCheckIcon,
  UserMinusIcon,
  UserPlusIcon,
  UserXIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { eventSwatchClassName } from "@/modules/events/lib/format-event-display";
import {
  type ActivityDetailItem,
  type ActivityFormatContext,
  type ActivityRowForDisplay,
  type ActivityTypeIcon,
  formatActivityRow,
} from "@/modules/workspaces/activity/lib/activity-feed";
import { DEFAULT_MEMBER_LIST_FILTERS } from "@/modules/workspaces/members/lib/member-list-filtering";

export type ActorOption = {
  id: string;
  label: string;
  membershipId: string | null;
};

export const ActivityRow = ({
  actorOptionsById,
  compactTimestamp,
  formatContext,
  row,
  workspaceSlug,
}: {
  actorOptionsById: ReadonlyMap<string, ActorOption>;
  compactTimestamp: boolean;
  formatContext: ActivityFormatContext;
  row: ActivityRowForDisplay;
  workspaceSlug: string;
}) => {
  const formatted = formatActivityRow(row, formatContext);
  const actor = row.actorUserId
    ? actorOptionsById.get(row.actorUserId)
    : undefined;

  return (
    <article
      aria-label={`${formatted.summary} ${formatted.actorLabel ?? ""} ${formatActivityTimestamp(row.createdAt, compactTimestamp)}`}
      className="grid grid-cols-[30px_minmax(0,1fr)] gap-2.5 border-border-1 border-b px-4 py-3 last:border-b-0 md:grid-cols-[30px_minmax(0,1fr)_auto]"
    >
      <span
        className={cn(
          "mt-0.5 grid size-7 place-items-center rounded-lg [&_svg]:size-4",
          activityIconToneClassName(formatted.tone),
        )}
      >
        {renderActivityIcon(formatted.icon)}
      </span>
      <div className="min-w-0">
        <ActivityTitle title={formatted.title} />
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xxs text-text-3">
          <ActivityDetailList
            actor={actor}
            actorLabel={formatted.actorLabel}
            details={formatted.details}
            workspaceSlug={workspaceSlug}
          />
          {row.event ? (
            <EventBadge event={row.event} workspaceSlug={workspaceSlug} />
          ) : null}
          <time
            className="font-mono text-or tabular-nums md:hidden"
            dateTime={row.createdAt}
          >
            {formatActivityTimestamp(row.createdAt, compactTimestamp)}
          </time>
        </div>
      </div>
      <time
        className="hidden whitespace-nowrap font-mono text-or text-text-3 tabular-nums md:block"
        dateTime={row.createdAt}
      >
        {formatActivityTimestamp(row.createdAt, compactTimestamp)}
      </time>
    </article>
  );
};

const ActivityTitle = ({
  title,
}: {
  title: ReturnType<typeof formatActivityRow>["title"];
}) => (
  <p className="min-w-0 truncate text-settings-subtitle leading-5 text-text-1">
    {title.prefix ? <span>{title.prefix} </span> : null}
    {title.subject ? (
      <span className="font-semibold text-foreground underline decoration-border-3 decoration-dotted underline-offset-4">
        {title.subject}
      </span>
    ) : null}
    {title.suffix ? <span>{title.suffix}</span> : null}
  </p>
);

const ActivityDetailList = ({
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
        key={`${detail.kind}:${index}:${detailLabel(detail)}`}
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
    {!first ? <span className="text-text-4">·</span> : null}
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
        <span className="text-text-4">{"→"}</span>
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
        {detail.tone === "added" ? "+ " : "− "}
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

const detailLabel = (detail: ActivityDetailItem): string => {
  if (detail.kind === "transition") return `${detail.from}:${detail.to}`;
  return detail.label;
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

const EventBadge = ({
  event,
  workspaceSlug,
}: {
  event: { id: string; slug: string; name: string };
  workspaceSlug: string;
}) => (
  <Link
    to="/$workspaceSlug/events/$eventSlug"
    params={{ workspaceSlug, eventSlug: event.slug }}
    className="inline-flex min-w-0 items-center gap-1.5 rounded border border-border-2 px-1.5 py-0.5 text-or text-text-2 hover:bg-muted hover:text-foreground"
    onClick={(clickEvent) => clickEvent.stopPropagation()}
  >
    <span
      className={cn(
        "inline-block size-2 shrink-0 rounded-[2px]",
        eventSwatchClassName(event.id),
      )}
      aria-hidden="true"
    />
    <span className="truncate">{event.name}</span>
  </Link>
);

const renderActivityIcon = (icon: ActivityTypeIcon): ReactNode => {
  switch (icon) {
    case "calendar":
      return <CalendarPlusIcon aria-hidden="true" />;
    case "file":
      return <FileTextIcon aria-hidden="true" />;
    case "key":
      return <KeyIcon aria-hidden="true" />;
    case "link":
      return <Link2Icon aria-hidden="true" />;
    case "mail":
      return <MailIcon aria-hidden="true" />;
    case "mail-x":
      return <MailXIcon aria-hidden="true" />;
    case "pencil":
      return <PencilIcon aria-hidden="true" />;
    case "rotate":
      return <RotateCcwIcon aria-hidden="true" />;
    case "shield":
      return <ShieldIcon aria-hidden="true" />;
    case "shield-off":
      return <ShieldOffIcon aria-hidden="true" />;
    case "tag":
      return <TagIcon aria-hidden="true" />;
    case "trash":
      return <Trash2Icon aria-hidden="true" />;
    case "unlink":
      return <Link2OffIcon aria-hidden="true" />;
    case "user-check":
      return <UserCheckIcon aria-hidden="true" />;
    case "user-minus":
      return <UserMinusIcon aria-hidden="true" />;
    case "user-plus":
      return <UserPlusIcon aria-hidden="true" />;
    case "user-x":
      return <UserXIcon aria-hidden="true" />;
    case "activity":
      return <ActivityIcon aria-hidden="true" />;
  }
};

const activityIconToneClassName = (
  tone: ReturnType<typeof formatActivityRow>["tone"],
): string => {
  switch (tone) {
    case "green":
      return "bg-status-green-soft text-status-green-fg";
    case "red":
      return "bg-status-red-soft text-status-red-fg";
    case "purple":
      return "bg-status-purple-soft text-status-purple-fg";
    case "gray":
      return "bg-surface-3 text-text-3";
    case "blue":
      return "bg-primary/10 text-primary";
  }
};

// TODO(locale): the dashboard is English-only at the time of writing, so the
// activity timestamp is hard-coded to en-US. When viewer-language i18n lands,
// thread the active locale through (likely via i18n's `useLocale()` once it
// exists) and pass it as the Intl.DateTimeFormat constructor's first arg.
const formatActivityTimestamp = (value: string, compact: boolean): string => {
  const date = new Date(value);
  if (compact) {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
};
