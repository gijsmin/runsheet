export type ActivityRowForDisplay = {
  id?: string | undefined;
  type: string;
  summary?: string | null;
  actorLabel?: string | null;
  actorType?: string | null;
  actorUserId?: string | null;
  actorUser?: {
    email?: string | null;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
  eventId?: string | null;
  event?: { id: string; slug: string; name: string } | null;
  targetType?: string | null;
  targetId?: string | null;
  /** Resolved target attendee for attendee-scoped rows (workspace/member feeds). */
  targetAttendee?: { id: string; name: string; displayId: string } | null;
  metadata?: unknown;
  createdAt: string;
};

export type ActivityPeriodLabel =
  | "activity.period.today"
  | "activity.period.yesterday"
  | "activity.period.earlier";

/**
 * Render density for the shared activity row + feeds.
 * - `default`: the full workspace feed (largest rows, context chips shown).
 * - `scoped`: a feed already scoped to one entity (e.g. an attendee's history);
 *   medium density, redundant attendee/event chips hidden by default.
 * - `compact`: the card-sized summary (e.g. an Overview "Latest history" card);
 *   smallest rows, actor-only secondary line, no chips.
 */
export type ActivityDensity = "default" | "scoped" | "compact";

export type WorkspaceActivityFilterChip = {
  id: string;
  kind: "actor" | "type" | "since" | "until" | "events";
  /** Full "Prefix: value" text, used for aria/removal labels. */
  label: string;
  /** Display prefix (e.g. "Type"). */
  prefix: string;
  /** Display value (e.g. "Member changes"). */
  valueLabel: string;
  /** Machine value used when removing the chip (e.g. a type id or user id). */
  value: string;
};

export type ActivityTypeIcon =
  | "activity"
  | "calendar"
  | "check"
  | "file"
  | "key"
  | "link"
  | "mail-x"
  | "pencil"
  | "rotate"
  | "shield"
  | "shield-off"
  | "tag"
  | "trash"
  | "unlink"
  | "user-check"
  | "user-plus"
  | "user-minus"
  | "user-x"
  | "x";

export type ActivityDetailItem =
  | { kind: "text"; label: string; tone?: "muted" | "default" | undefined }
  | { kind: "transition"; from: string; to: string }
  | { kind: "permission"; label: string; tone: "added" | "removed" };

export type FormattedActivityRow = {
  summary: string;
  title: {
    prefix: string;
    subject?: string | null | undefined;
    suffix?: string | undefined;
  };
  actorLabel: string | null;
  details: ActivityDetailItem[];
  icon: ActivityTypeIcon;
  tone: "blue" | "green" | "red" | "purple" | "gray";
  secondary: string | null;
};

export type ActivityFormatContext = {
  invitations?:
    | readonly {
        id: string;
        email: string;
        role?: { id: string; name: string } | null | undefined;
      }[]
    | undefined;
  members?: readonly { id: string; label: string }[] | undefined;
  roles?: readonly { id: string; name: string }[] | undefined;
};
