import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronRightIcon, MoreHorizontalIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import type {
  AssignedItem,
  DetailField,
  HistoryEntry,
  LifecycleTone,
  Note,
} from "./attendee-detail-view-model";

/**
 * Presentational atoms for the static attendee-detail design page. Colors use
 * existing design-system tokens (the soft/fg lifecycle classes match the
 * mapping in @runsheet/ui StatusBadge); dimensions use the Tailwind v4 numeric
 * spacing scale. Rest-state only — no hover/focus/edit affordances.
 */

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

/* ------------------------------------------------------------- Block + Surface */

export const BlockHeader = ({
  title,
  count,
  action,
}: {
  title: string;
  count?: number | undefined;
  action?: ReactNode | undefined;
}) => (
  <div className="flex items-center gap-2 px-0.5 pb-2">
    <h2 className="font-semibold text-text-2 text-xxs">
      {title}
      {count !== undefined ? (
        <span className="ml-1.5 font-medium text-text-4 tabular-nums">
          {count}
        </span>
      ) : null}
    </h2>
    {action ? (
      <>
        <div className="flex-1" />
        {action}
      </>
    ) : null}
  </div>
);

export const Surface = ({
  className,
  children,
}: {
  className?: string | undefined;
  children: ReactNode;
}) => (
  <div
    className={cn(
      "overflow-hidden rounded-lg border border-border-1 bg-card",
      className,
    )}
  >
    {children}
  </div>
);

export type BlockProps = ComponentProps<"section"> & {
  title: string;
  count?: number | undefined;
  action?: ReactNode | undefined;
  surfaceClassName?: string | undefined;
};

export const Block = ({
  title,
  count,
  action,
  surfaceClassName,
  children,
  ...props
}: BlockProps) => (
  <section {...props}>
    <BlockHeader title={title} count={count} action={action} />
    <Surface className={surfaceClassName}>{children}</Surface>
  </section>
);

/** Footer link inside a surface ("View all notes", "View full history"). */
export const SecLink = ({ children }: { children: ReactNode }) => (
  <Button
    type="button"
    variant="ghost"
    className="flex h-auto w-full justify-start rounded-none border-border-1 border-t px-3.5 py-2.5 font-medium text-brand-soft-fg text-xxs hover:bg-hover"
  >
    {children}
    <ChevronRightIcon className="size-3 text-text-4" aria-hidden="true" />
  </Button>
);

/* ----------------------------------------------------------------- Status pills */

const STATUS_BADGE_TONE: Record<LifecycleTone, StatusBadgeTone> = {
  pending: "warning",
  approved: "success",
  declined: "danger",
  issued: "neutral",
};

/** Smaller item-row status badge. */
const ItemStatusBadge = ({ tone }: { tone: LifecycleTone }) => (
  <StatusBadge
    label={capitalize(tone)}
    tone={STATUS_BADGE_TONE[tone]}
    dot
    className="px-2 py-0.5 text-or"
  />
);

/* ------------------------------------------------------------------ Meta line */

/** Dot-separated meta segments ("Credential · All-access · Days 1–3"). */
export const DotMeta = ({ segments }: { segments: string[] }) => (
  <>
    {segments.map((segment, index) => (
      <span key={segment}>
        {index > 0 ? <span className="px-1 text-text-4">·</span> : null}
        {segment}
      </span>
    ))}
  </>
);

/* ------------------------------------------------------------- Assigned item row */

export const AssignedItemRow = ({ item }: { item: AssignedItem }) => (
  <div className="grid grid-cols-[30px_1fr_auto_28px] items-center gap-3 px-3.5 py-2.5 [&+&]:border-border-1 [&+&]:border-t max-lg:grid-cols-[30px_1fr_28px] max-lg:items-start max-lg:[grid-template-areas:'ic_main_more'_'ic_end_end']">
    <AssignedItemGlyph
      icon={item.icon}
      color={item.color}
      size={30}
      className="max-lg:[grid-area:ic]"
    />
    <div className="min-w-0 max-lg:[grid-area:main]">
      <div className="font-medium text-foreground">
        {item.quantity ? (
          <span className="text-text-2 tabular-nums">{item.quantity} </span>
        ) : null}
        {item.name}
      </div>
      <div className="mt-0.5 truncate text-text-3 text-xxs">
        <DotMeta segments={item.meta} />
      </div>
    </div>
    <div className="flex items-center gap-2.5 max-lg:[grid-area:end] max-lg:pt-1.5">
      {item.detail ? (
        <span className="text-or text-text-3 tabular-nums">{item.detail}</span>
      ) : null}
      <ItemStatusBadge tone={item.status} />
    </div>
    <Button
      type="button"
      aria-label="More"
      variant="ghost"
      size="icon-xs"
      className="text-text-2 max-lg:[grid-area:more]"
    >
      <MoreHorizontalIcon className="size-4" aria-hidden="true" />
    </Button>
  </div>
);

/* ------------------------------------------------------------------- Notes */

export const NoteAvatar = ({
  initials,
  className,
}: {
  initials: string;
  className?: string;
}) => (
  <span
    className={cn(
      "grid place-items-center rounded-full bg-surface-3 font-semibold text-or text-text-2",
      className,
    )}
  >
    {initials}
  </span>
);

export const NoteItem = ({
  note,
  topBorder = true,
}: {
  note: Note;
  topBorder?: boolean;
}) => (
  <div
    className={cn(
      "grid grid-cols-[22px_1fr] gap-2.5 px-3.5 py-3",
      topBorder && "border-border-1 border-t",
    )}
  >
    <NoteAvatar initials={note.initials} className="size-6" />
    <div className="min-w-0">
      <div className="flex items-baseline gap-2">
        <span className="font-medium text-foreground text-xxs">
          {note.author}
        </span>
        <span className="text-or text-text-3">{note.when}</span>
      </div>
      <p className="mt-0.5 text-foreground leading-relaxed">{note.body}</p>
    </div>
  </div>
);

/* ----------------------------------------------------------------- Activity */

const AUDIT_DOT: Record<HistoryEntry["dot"], string> = {
  neutral: "bg-text-4",
  green: "bg-status-green",
  indigo: "bg-primary",
};

export const AuditTimeline = ({ entries }: { entries: HistoryEntry[] }) => (
  <div className="relative px-3.5 pt-2 pb-2.5 before:absolute before:top-4 before:bottom-4 before:left-5 before:w-px before:bg-border-2 before:content-['']">
    {entries.map((entry) => (
      <div
        key={entry.id}
        className="relative grid grid-cols-[13px_1fr] items-start gap-3 py-2"
      >
        <span
          className={cn(
            "mt-1 ml-1 size-2 rounded-full ring-2 ring-card",
            AUDIT_DOT[entry.dot],
          )}
        />
        <div>
          <div className="text-text-2 text-xxs leading-snug">
            {entry.segments.map((segment, index) =>
              segment.strong ? (
                <b
                  key={`${entry.id}-${index}`}
                  className="font-medium text-foreground"
                >
                  {segment.text}
                </b>
              ) : (
                <span key={`${entry.id}-${index}`}>{segment.text}</span>
              ),
            )}
          </div>
          <div className="mt-0.5 text-or text-text-4 tabular-nums">
            {entry.when}
          </div>
        </div>
      </div>
    ))}
  </div>
);

/* ------------------------------------------------------------- Property rows */

export const PropRow = ({ field }: { field: DetailField }) => (
  <div className="grid min-h-9 grid-cols-[140px_1fr_20px] items-center gap-2.5 px-3.5 py-0.5 [&+&]:border-border-1 [&+&]:border-t max-lg:grid-cols-[108px_1fr_20px] max-lg:gap-2">
    <span className="text-text-3 text-xs">{field.key}</span>
    <span className="min-w-0 text-foreground">{field.value}</span>
    <span aria-hidden="true" />
  </div>
);
