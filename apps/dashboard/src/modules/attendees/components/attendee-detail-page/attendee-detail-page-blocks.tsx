import { cn } from "@runsheet/ui/lib/utils";
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "./attendee-detail-page-icons";
import type {
  AssignedItem,
  DetailField,
  HistoryEntry,
  ItemCategory,
  LifecycleTone,
  Note,
} from "./attendee-detail-page-sample-data";

/**
 * Presentational atoms for the static attendee-detail design page. Colors use
 * existing design-system tokens (the soft/fg lifecycle classes match the
 * mapping in @runsheet/ui StatusBadge); dimensions use the Tailwind v4 numeric
 * spacing scale. Rest-state only — no hover/focus/edit affordances.
 */

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

/* ------------------------------------------------------------------ Buttons */

export type BtnProps = ComponentProps<"button"> & {
  variant?: "default" | "primary";
  size?: "default" | "sm" | "icon";
  icon?: IconName;
};

export const Btn = ({
  variant = "default",
  size = "default",
  icon,
  className,
  children,
  ...props
}: BtnProps) => (
  <button
    type="button"
    className={cn(
      "inline-flex items-center justify-center gap-1.5 rounded-md border font-medium whitespace-nowrap",
      variant === "primary"
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border-2 bg-card text-foreground",
      size === "default" && "px-3 py-1.5 text-xs",
      size === "sm" && "px-2 py-1 text-xxs",
      size === "icon" && "size-7.5",
      className,
    )}
    {...props}
  >
    {icon ? (
      <Icon
        name={icon}
        size={13}
        className={
          variant === "primary" ? "text-primary-foreground/85" : "text-text-3"
        }
      />
    ) : null}
    {children}
  </button>
);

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
  <button
    type="button"
    className="flex w-full items-center gap-1.5 border-border-1 border-t px-3.5 py-2.5 font-medium text-brand-soft-fg text-xxs"
  >
    {children}
    <Icon name="ic-chev" size={12} className="text-text-4" />
  </button>
);

/* ----------------------------------------------------------------- Status pills */

const TONE_SOFT: Record<LifecycleTone, string> = {
  pending:
    "bg-status-yellow-soft text-status-yellow-fg border-status-yellow/40",
  approved: "bg-status-green-soft text-status-green-fg border-status-green/30",
  declined: "bg-status-red-soft text-status-red-fg border-status-red/30",
  issued: "bg-surface-3 text-foreground border-border-2",
};

const TONE_DOT: Record<LifecycleTone, string> = {
  pending: "bg-status-yellow",
  approved: "bg-status-green",
  declined: "bg-status-red",
  issued: "bg-foreground",
};

/** Header / summary status pill (22px tall, bordered soft chip). */
export const StatusPill = ({
  tone,
  label,
}: {
  tone: LifecycleTone;
  label: string;
}) => (
  <span
    className={cn(
      "inline-flex h-5.5 items-center gap-1.5 rounded-full border pr-2.5 pl-2 font-medium text-xxs whitespace-nowrap",
      TONE_SOFT[tone],
    )}
  >
    <span className={cn("size-1.75 rounded-full", TONE_DOT[tone])} />
    {label}
  </span>
);

const BADGE_TONE: Record<LifecycleTone, string> = {
  pending: "bg-status-yellow-soft text-status-yellow-fg border-transparent",
  approved: "bg-status-green-soft text-status-green-fg border-transparent",
  declined: "bg-status-red-soft text-status-red-fg border-transparent",
  issued: "bg-surface-3 text-foreground border-border-2",
};

/** Smaller item-row status badge (11px). */
export const ItemBadge = ({ tone }: { tone: LifecycleTone }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-medium text-or whitespace-nowrap",
      BADGE_TONE[tone],
    )}
  >
    <span className={cn("size-1.5 rounded-full", TONE_DOT[tone])} />
    {capitalize(tone)}
  </span>
);

/* ------------------------------------------------------------------ Meta line */

/** Dot-separated meta segments ("Credential · All-access · Days 1–3"). */
export const DotMeta = ({ segments }: { segments: string[] }) => (
  <>
    {segments.map((segment, index) => (
      <span key={segment}>
        {index > 0 ? <span className="px-1.25 text-text-4">·</span> : null}
        {segment}
      </span>
    ))}
  </>
);

/* ------------------------------------------------------------- Assigned item row */

const CATEGORY_CHIP: Record<ItemCategory, string> = {
  credential: "bg-brand-soft text-brand",
  vehicle: "bg-status-blue-soft text-status-blue-fg",
  fb: "bg-status-orange-soft text-status-orange-fg",
};

export const AssignedItemRow = ({ item }: { item: AssignedItem }) => (
  <div className="grid grid-cols-[30px_1fr_auto_28px] items-center gap-3 px-3.5 py-2.5 [&+&]:border-border-1 [&+&]:border-t max-[900px]:grid-cols-[30px_1fr_28px] max-[900px]:items-start max-[900px]:[grid-template-areas:'ic_main_more'_'ic_end_end']">
    <span
      className={cn(
        "grid size-7.5 place-items-center rounded-lg max-[900px]:[grid-area:ic]",
        CATEGORY_CHIP[item.category],
      )}
    >
      <Icon name={item.icon} size={16} />
    </span>
    <div className="min-w-0 max-[900px]:[grid-area:main]">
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
    <div className="flex items-center gap-2.5 max-[900px]:[grid-area:end] max-[900px]:pt-1.5">
      {item.detail ? (
        <span className="text-or text-text-3 tabular-nums">{item.detail}</span>
      ) : null}
      <ItemBadge tone={item.status} />
    </div>
    <button
      type="button"
      aria-label="More"
      className="grid size-7 place-items-center rounded-md text-text-2 max-[900px]:[grid-area:more]"
    >
      <Icon name="ic-dots" size={17} />
    </button>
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
    <NoteAvatar initials={note.initials} className="size-5.5" />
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
        className="relative grid grid-cols-[13px_1fr] items-start gap-2.75 py-1.75"
      >
        <span
          className={cn(
            "mt-1 ml-0.75 size-1.75 rounded-full ring-2 ring-card",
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
  <div className="grid min-h-8.5 grid-cols-[140px_1fr_20px] items-center gap-2.5 px-3.5 py-0.5 [&+&]:border-border-1 [&+&]:border-t max-[900px]:grid-cols-[108px_1fr_20px] max-[900px]:gap-2">
    <span className="text-text-3 text-xs">{field.key}</span>
    <span className="min-w-0 text-foreground">{field.value}</span>
    <span aria-hidden="true" />
  </div>
);
