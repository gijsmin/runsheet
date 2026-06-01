import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronLeftIcon, PencilIcon } from "lucide-react";
import { type ReactNode, useId, useRef } from "react";
import { useInlineEdit } from "@/modules/attendees/components/inline-editable-field";
import {
  getAttendeeStatusLabelKey,
  getAttendeeStatusTone,
} from "@/modules/attendees/lib/attendee-detail-status";
import {
  inlineTextValueEquals,
  validateInlineEmail,
  validateInlineName,
} from "@/modules/attendees/lib/inline-edit";
import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";

/** Assigned-item credential shown as a soft pill under the attendee name. */
export type AttendeeDetailHeaderItemBadge = {
  key: string;
  label: string;
  color: string | null;
};

type AttendeeDetailHeaderProps = {
  name: string;
  email: string | null;
  displayId: string;
  attendeeId: string;
  /** Guestlist name — the first segment of the identity subtitle. */
  guestlistName: string;
  /** Role/company value (resolved by the drawer), shown between guestlist and id. */
  subtitleDetail: string | null;
  status: AttendeeStatusGroup;
  /** Assigned-item credentials rendered as soft color pills (VIP, Parking, …). */
  itemBadges: readonly AttendeeDetailHeaderItemBadge[];
  /** Short name of a linked attendee for the "Related · {name}" pill, or null. */
  relatedLabel: string | null;
  /** `attendee.update` + not archived: name/email edit inline (backend stays authoritative). */
  canEdit: boolean;
  /** Persists the inline name edit; rejects on failure (mapped to inline error + toast). */
  onSaveName: (value: string) => Promise<unknown>;
  /** Persists the inline email edit (`null` clears it). */
  onSaveEmail: (value: string | null) => Promise<unknown>;
  /** Optional overflow (⋯) menu rendered next to the close button (delete/change list). */
  actions?: ReactNode;
  onClose: () => void;
};

/**
 * Identity-first attendee drawer header (design `AttendeeDetailHeader`; CONFIRMED
 * PRODUCT DECISION — name + email edit inline here, not in the Overview grid): a
 * 40px deterministic avatar, the click-to-edit name, an editable email line, a
 * `guestlist · role · display-id` subtitle, then a badge row carrying the status
 * pill, assigned-item credentials, and an optional related-attendee pill. Scoped
 * action icons (overflow + close) sit top-right on desktop; mobile gets a back
 * button. When the viewer lacks `attendee.update` or the event is archived, name
 * and email render as static text with no edit affordance.
 */
export const AttendeeDetailHeader = ({
  name,
  email,
  displayId,
  attendeeId,
  guestlistName,
  subtitleDetail,
  status,
  itemBadges,
  relatedLabel,
  canEdit,
  onSaveName,
  onSaveEmail,
  actions,
  onClose,
}: AttendeeDetailHeaderProps) => {
  const t = useTranslation();
  const statusLabel = t(getAttendeeStatusLabelKey(status));

  return (
    <div className="shrink-0">
      <div className="flex h-11 items-center justify-between border-border-1 border-b bg-canvas px-3 lg:hidden">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1 rounded-md px-2 py-1.5 font-medium text-sm text-text-2 transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <ChevronLeftIcon className="-ml-1 size-4" aria-hidden="true" />
          {t("attendees.detail.close")}
        </button>
        {actions}
      </div>
      <div className="relative border-border-1 border-b bg-canvas px-5 pt-4 pb-4">
        <div className="absolute top-3.5 right-4 hidden items-center gap-1 lg:flex">
          {actions}
          <WorkspaceCloseButton
            onClick={onClose}
            label={t("attendees.detail.close")}
            className="size-7 border border-border-2 bg-surface text-text-3 shadow-xs hover:bg-surface hover:text-foreground"
          />
        </div>
        <div className="flex min-w-0 items-start gap-3 pr-16">
          <SeededAvatar
            name={name}
            seed={attendeeId}
            className="size-10 shrink-0 text-sm"
          />
          <div className="min-w-0 flex-1">
            <HeaderName name={name} canEdit={canEdit} onSave={onSaveName} />
            <HeaderEmail email={email} canEdit={canEdit} onSave={onSaveEmail} />
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-text-3 text-xs">
              <span className="min-w-0 truncate">{guestlistName}</span>
              {subtitleDetail ? (
                <>
                  <span aria-hidden="true" className="text-text-4">
                    ·
                  </span>
                  <span className="min-w-0 truncate">{subtitleDetail}</span>
                </>
              ) : null}
              <span aria-hidden="true" className="text-text-4">
                ·
              </span>
              <span className="shrink-0 font-mono tabular-nums">
                {displayId}
              </span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <StatusBadge
                tone={getAttendeeStatusTone(status)}
                label={statusLabel}
                className="h-[22px] rounded-full px-2 text-[11px]"
              />
              {itemBadges.map((badge) => (
                <HeaderItemPill
                  key={badge.key}
                  label={badge.label}
                  color={badge.color}
                />
              ))}
              {relatedLabel ? (
                <span className="inline-flex h-[22px] max-w-[12rem] items-center truncate rounded-full border border-border-2 bg-surface-2 px-2 text-[11px] text-text-2">
                  {t("attendees.detail.relatedBadge", { name: relatedLabel })}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Inline-editable attendee name in the header (CONFIRMED PRODUCT DECISION). At
 * rest it is the bold identity heading; clicking it (a real button — keyboard
 * reachable) swaps to a same-size input seeded with the name. Enter/blur commit,
 * Escape cancels, an unchanged value is a no-op, and an empty name is rejected
 * inline. Read-only viewers see the static heading with no edit affordance.
 */
const HeaderName = ({
  name,
  canEdit,
  onSave,
}: {
  name: string;
  canEdit: boolean;
  onSave: (value: string) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const editLabel = t("attendees.overview.editFieldAria", {
    field: t("attendees.fields.name"),
  });
  const {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } = useInlineEdit<string, string>({
    value: name,
    triggerRef,
    toDraft: () => name,
    validate: validateInlineName,
    equals: (next, base) => next.trim() === base.trim(),
    commit: onSave,
  });

  // Enter/Escape return focus to the read trigger (a11y); blur leaves it alone.
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      requestRefocus();
      commitNow(state.draft);
    } else if (event.key === "Escape") {
      event.preventDefault();
      requestRefocus();
      cancel();
    }
  };

  const headingClass =
    "min-w-0 truncate font-semibold text-base text-foreground leading-6 tracking-[-0.01em]";

  if (!canEdit) {
    return <h2 className={headingClass}>{name}</h2>;
  }

  if (state.mode === "edit") {
    return (
      <>
        <Input
          size="sm"
          autoFocus
          aria-label={t("attendees.fields.name")}
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
          disabled={pending}
          value={state.draft}
          className="h-7 w-full font-semibold text-base leading-6 tracking-[-0.01em]"
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={() => commitNow(state.draft)}
          onKeyDown={onKeyDown}
        />
        {state.errorKey ? (
          <p id={errorId} role="alert" className="text-destructive text-xs">
            {t(state.errorKey as TranslationKey)}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <h2 className={headingClass}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={editLabel}
        onClick={beginEdit}
        className="group/header-edit -mx-1 flex w-full min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-left outline-none transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand-soft"
      >
        <span className="min-w-0 truncate">{name}</span>
        <HeaderEditPencil />
      </button>
    </h2>
  );
};

/**
 * Inline-editable email line under the name. At rest it reads as a muted
 * secondary line; an empty email renders the "Add email" placeholder. Clicking
 * opens an email input (Enter/blur commit, Escape cancels). Email is optional:
 * clearing it persists `null`. Read-only viewers see static text or nothing.
 */
const HeaderEmail = ({
  email,
  canEdit,
  onSave,
}: {
  email: string | null;
  canEdit: boolean;
  onSave: (value: string | null) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const editLabel = t("attendees.overview.editFieldAria", {
    field: t("attendees.fields.email"),
  });
  const placeholder = t("attendees.detail.addEmail");
  const {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } = useInlineEdit<string, string | null>({
    value: email,
    triggerRef,
    toDraft: () => email ?? "",
    validate: validateInlineEmail,
    equals: inlineTextValueEquals,
    commit: onSave,
  });

  // Enter/Escape return focus to the read trigger (a11y); blur leaves it alone.
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      requestRefocus();
      commitNow(state.draft);
    } else if (event.key === "Escape") {
      event.preventDefault();
      requestRefocus();
      cancel();
    }
  };

  // Read-only with no email: render nothing rather than a placeholder.
  if (!canEdit) {
    if (!email) return null;
    return (
      <p className="mt-0.5 min-w-0 truncate text-[12.5px] text-text-2 leading-5">
        {email}
      </p>
    );
  }

  if (state.mode === "edit") {
    return (
      <>
        <Input
          size="sm"
          autoFocus
          type="email"
          aria-label={t("attendees.fields.email")}
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
          disabled={pending}
          value={state.draft}
          className="mt-0.5 h-6 w-full text-[12.5px] leading-5"
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={() => commitNow(state.draft)}
          onKeyDown={onKeyDown}
        />
        {state.errorKey ? (
          <p id={errorId} role="alert" className="text-destructive text-xs">
            {t(state.errorKey as TranslationKey)}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <button
      ref={triggerRef}
      type="button"
      aria-label={editLabel}
      onClick={beginEdit}
      className={cn(
        "group/header-edit -mx-1 mt-0.5 flex w-full min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-[12.5px] leading-5 outline-none transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand-soft",
        email ? "text-text-2" : "text-text-3",
      )}
    >
      <span className="min-w-0 truncate">{email ?? placeholder}</span>
      <HeaderEditPencil />
    </button>
  );
};

/** Pencil edit hint revealed on hover/focus of an editable header value. */
const HeaderEditPencil = () => (
  <PencilIcon
    className="size-3 shrink-0 text-text-3 opacity-0 transition-opacity group-hover/header-edit:opacity-100 group-focus-visible/header-edit:opacity-100"
    aria-hidden="true"
  />
);

const HeaderItemPill = ({
  label,
  color,
}: {
  label: string;
  color: string | null;
}) => {
  const tone = color ?? "var(--brand)";
  return (
    <span
      className="inline-flex h-[22px] max-w-[10rem] items-center rounded-full border px-2 font-medium text-[11px]"
      style={{
        backgroundColor: `color-mix(in oklab, ${tone} 12%, transparent)`,
        borderColor: `color-mix(in oklab, ${tone} 22%, transparent)`,
        color: `color-mix(in oklab, ${tone} 62%, var(--foreground))`,
      }}
    >
      <span className="truncate">{label}</span>
    </span>
  );
};
