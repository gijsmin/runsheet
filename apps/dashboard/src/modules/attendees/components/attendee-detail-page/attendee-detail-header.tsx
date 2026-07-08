import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  ExternalLinkIcon,
  MailIcon,
  MenuIcon,
  MoreHorizontalIcon,
  XIcon,
} from "lucide-react";
import { startTransition, useRef, useState } from "react";
import { toast } from "sonner";
import { InlineEditableValue } from "@/components/inline-edit";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import { HeaderEmail } from "@/modules/attendees/components/attendee-detail-header-inline-fields";
import { validateInlineName } from "@/modules/attendees/lib/inline-edit";
import type {
  AttendeeDetailData,
  AttendeeDetailEditing,
  LifecycleTone,
} from "./attendee-detail-view-model";

export type AttendeeDetailListContext = {
  backLabel: string;
  onBack?: (() => void) | undefined;
  position?:
    | { index: number; total: number; suffix?: string | undefined }
    | undefined;
  onPrevious?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
};

const STATUS_BADGE_TONE: Record<LifecycleTone, StatusBadgeTone> = {
  pending: "warning",
  approved: "success",
  declined: "danger",
  issued: "neutral",
  "checked-in": "info",
};

export const AttendeeDetailContextBar = ({
  listContext,
  onMenu,
}: {
  listContext: AttendeeDetailListContext;
  onMenu?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  return (
    <div className="flex items-center gap-2 border-border-1 border-b bg-muted px-4 py-2 max-lg:border-border-2 max-lg:bg-card max-lg:px-3.5 max-lg:py-2">
      <Button
        type="button"
        onClick={onMenu}
        aria-label={t("attendees.detail.page.openMenu")}
        variant="ghost"
        size="icon-sm"
        className="hidden text-text-2 max-lg:inline-flex"
      >
        <MenuIcon className="size-4" aria-hidden="true" />
      </Button>
      <Button
        type="button"
        onClick={listContext.onBack}
        variant="outline"
        size="xs"
        className="h-7 rounded-full bg-card pr-3 pl-2 font-medium text-foreground text-xxs"
      >
        <ArrowLeftIcon className="size-3.5 text-text-3" aria-hidden="true" />
        {listContext.backLabel}
      </Button>
      <div className="flex-1" />
      {listContext.position ? (
        <div className="inline-flex items-center gap-1.5">
          <span className="px-1 text-text-3 text-xxs tabular-nums whitespace-nowrap">
            <b className="font-medium text-foreground">
              {listContext.position.index}
            </b>
            {""}
            of {listContext.position.total}
            {listContext.position.suffix ? (
              <span className="max-lg:hidden">
                {""}
                {listContext.position.suffix}
              </span>
            ) : null}
          </span>
          <Button
            type="button"
            onClick={listContext.onPrevious}
            aria-label={t("attendees.detail.page.previousAttendee")}
            variant="outline"
            size="icon-xs"
            className="bg-card text-text-2"
          >
            <ChevronRightIcon className="size-3.5 rotate-180" aria-hidden />
          </Button>
          <Button
            type="button"
            onClick={listContext.onNext}
            aria-label={t("attendees.detail.page.nextAttendee")}
            variant="outline"
            size="icon-xs"
            className="bg-card text-text-2"
          >
            <ChevronRightIcon className="size-3.5" aria-hidden />
          </Button>
        </div>
      ) : null}
    </div>
  );
};

/**
 * Copy-to-clipboard quick action for the header email. Operators (access /
 * check-in staff) copy attendee emails constantly, so it sits inline next to the
 * address in both the read-only and inline-edit layouts. Clipboard failures are
 * surfaced rather than swallowed.
 */
const CopyEmailButton = ({ email }: { email: string }) => {
  const t = useTranslation();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      toast.success(t("attendees.detail.emailCopied"));
    } catch {
      toast.error(t("attendees.detail.copyEmailFailed"));
    }
  };
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      onClick={() => void copy()}
      aria-label={t("attendees.detail.copyEmail")}
      className="shrink-0 text-text-4 hover:text-text-2"
    >
      <CopyIcon className="size-3" aria-hidden="true" />
    </Button>
  );
};

const AttendeeActionsMenu = ({ briefingUrl }: { briefingUrl: string }) => {
  const t = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={t("attendees.detail.actionsMenu")}
          />
        }
      >
        <MoreHorizontalIcon className="size-4 text-text-2" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          onClick={() =>
            window.open(briefingUrl, "_blank", "noopener,noreferrer")
          }
        >
          <ExternalLinkIcon aria-hidden="true" />
          {t("attendees.detail.openBriefingPage")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const EditableName = ({
  name,
  onSave,
}: {
  name: string;
  onSave: (value: string) => Promise<unknown>;
}) => {
  const t = useTranslation();
  return (
    <h1 className="min-w-0">
      <InlineEditableValue<string>
        value={name}
        placeholder={name}
        ariaLabel={t("common.inlineEdit.editField", { field: name })}
        validate={validateInlineName}
        equals={(next, base) => next.trim() === base.trim()}
        commit={onSave}
        pendingLabel={t("common.inlineEdit.saving")}
        onCommitError={(_, errorKey) =>
          toast.error(t(errorKey as TranslationKey))
        }
        matchPreviewWidth
        minWidth="3rem"
        previewTruncate={false}
        refocusOnKeyboardExit={false}
        className="inline-flex max-w-full"
        previewClassName="h-8 items-start p-1 font-semibold text-foreground text-xl leading-tight tracking-normal whitespace-nowrap hover:bg-hover"
        inputClassName="-ml-[3px] h-8 rounded-md bg-surface-2 px-1.5 font-semibold text-foreground text-xl leading-tight tracking-normal shadow-none focus-visible:ring-2 aria-invalid:ring-2 md:text-xl"
      />
    </h1>
  );
};

const DecisionButtons = ({
  editing,
  status,
  variant,
  onOptimisticDecision,
}: {
  editing: AttendeeDetailEditing;
  status: LifecycleTone;
  variant: "header" | "mobile";
  /** Flips the header badge optimistically; reverts if the mutation rejects. */
  onOptimisticDecision?: ((status: LifecycleTone) => void) | undefined;
}) => {
  const t = useTranslation();
  const [pending, setPending] = useState<"approve" | "decline" | null>(null);
  const [declineOpen, setDeclineOpen] = useState(false);
  const submittingRef = useRef(false);

  if (status !== "pending") return null;
  if (!editing.canApprove && !editing.canDecline) return null;

  const run = (
    kind: "approve" | "decline",
    action: () => Promise<unknown>,
    successMessage: string,
  ) => {
    // Ref guard blocks a same-tick double-click before `disabled` re-renders.
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(kind);
    // `action` resolves only after the awaited refetch, so the optimistic status
    // holds until the base catches up; the transition reverts it only on error.
    startTransition(async () => {
      onOptimisticDecision?.(kind === "approve" ? "approved" : "declined");
      try {
        await action();
        toast.success(successMessage);
      } catch (error) {
        toast.error(t(getSafeAppErrorMessageKey(coerceAppError(error))));
      } finally {
        setPending(null);
        submittingRef.current = false;
      }
    });
  };

  const busy = pending !== null;
  const count = editing.pendingItemCount;
  // The decision resolves the pending allocations too only when the viewer holds
  // `item.approve` (the same flag the container uses to send `includeItems`).
  const includesItems = editing.canApproveItems && count > 0;
  const pl = (one: TranslationKey, many: TranslationKey) =>
    t(count === 1 ? one : many, { count });

  // Buttons keep short fixed verbs; the scope lives in this caption so the
  // layout never shifts with the count. Degradation stays visible: a viewer
  // without `item.approve` is told the allocations stay pending.
  const caption = !editing.canApprove
    ? null
    : includesItems
      ? pl(
          "attendees.actionBar.approveScopeWithAllocations",
          "attendees.actionBar.approveScopeWithAllocationsPlural",
        )
      : count > 0
        ? pl(
            "attendees.actionBar.approveScopeAttendeeOnly",
            "attendees.actionBar.approveScopeAttendeeOnlyPlural",
          )
        : null;
  const approveSuccess = includesItems
    ? pl(
        "attendees.actionBar.approveSuccessWithAllocations",
        "attendees.actionBar.approveSuccessWithAllocationsPlural",
      )
    : t("attendees.actionBar.approveSuccess");
  const declineSuccess = includesItems
    ? pl(
        "attendees.actionBar.declineSuccessWithAllocations",
        "attendees.actionBar.declineSuccessWithAllocationsPlural",
      )
    : t("attendees.actionBar.declineSuccess");

  const fill = variant === "mobile" ? "flex-1" : undefined;
  const captionEl = caption ? (
    <span
      className={cn(
        "text-text-3 text-xxs",
        variant === "mobile" ? "text-center" : "text-right",
      )}
    >
      {caption}
    </span>
  ) : null;

  return (
    <>
      <div
        className={cn(
          "flex flex-col gap-1",
          variant === "mobile" ? "min-w-0 flex-1" : "items-end",
        )}
      >
        {variant === "mobile" ? captionEl : null}
        <div
          className={cn(
            "flex items-center",
            variant === "mobile" ? "w-full gap-2" : "gap-1.5",
          )}
        >
          {editing.canApprove ? (
            <Button
              variant="default"
              size="sm"
              className={fill}
              disabled={busy}
              onClick={() => run("approve", editing.onApprove, approveSuccess)}
            >
              <CheckIcon className="size-3.5" aria-hidden="true" />
              {includesItems
                ? t("attendees.actionBar.approveAll")
                : t("attendees.actionBar.approve")}
            </Button>
          ) : null}
          {editing.canDecline ? (
            <Button
              variant="outline"
              size="sm"
              className={fill}
              disabled={busy}
              onClick={() => setDeclineOpen(true)}
            >
              <XIcon className="size-3.5 text-text-3" aria-hidden="true" />
              {t("attendees.actionBar.decline")}
            </Button>
          ) : null}
        </div>
        {variant === "header" ? captionEl : null}
      </div>
      <ConfirmDialog
        open={declineOpen}
        onOpenChange={setDeclineOpen}
        tone="destructive"
        title={t("attendees.actionBar.declineConfirmTitle")}
        description={
          includesItems
            ? t("attendees.actionBar.declineConfirmBody")
            : t("attendees.actionBar.declineConfirmBodyAttendeeOnly")
        }
        confirmLabel={t("attendees.actionBar.declineConfirmAction")}
        cancelLabel={t("common.cancel")}
        confirming={pending === "decline"}
        onConfirm={() => {
          setDeclineOpen(false);
          run("decline", editing.onDecline, declineSuccess);
        }}
      />
    </>
  );
};

export const AttendeeDetailHeader = ({
  attendee,
  editing,
  onOptimisticDecision,
}: {
  attendee: AttendeeDetailData["attendee"];
  editing?: AttendeeDetailEditing | undefined;
  /** Flips the header badge optimistically; reverts if the mutation rejects. */
  onOptimisticDecision?: ((status: LifecycleTone) => void) | undefined;
}) => {
  const t = useTranslation();
  const canEdit = editing?.canEditFields ?? false;
  return (
    <header className="flex items-start gap-3.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && editing ? (
            <EditableName name={attendee.name} onSave={editing.onSaveName} />
          ) : (
            <h1 className="font-semibold text-foreground text-xl leading-tight tracking-tight">
              {attendee.name}
            </h1>
          )}
          <span className="rounded-md border border-border-3 bg-card px-2 py-0.5 font-mono text-text-2">
            {attendee.displayId}
          </span>
          <StatusBadge
            label={attendee.statusLabel}
            tone={STATUS_BADGE_TONE[attendee.status]}
            variant="outline"
            className="h-5.5 pr-2.5 pl-2 text-xxs"
          />
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <span className="flex w-full min-w-0 items-center gap-1.5 text-text-2 text-xs">
            <MailIcon
              className="size-3.5 shrink-0 text-text-4 -mb-1"
              aria-hidden
            />
            {canEdit && editing ? (
              <HeaderEmail
                email={attendee.email || null}
                canEdit
                onSave={editing.onSaveEmail}
              />
            ) : attendee.email ? (
              <a
                href={`mailto:${attendee.email}`}
                className="min-w-0 break-all hover:underline"
              >
                {attendee.email}
              </a>
            ) : (
              <span className="break-all">{attendee.email}</span>
            )}
            {attendee.email ? <CopyEmailButton email={attendee.email} /> : null}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-start gap-1.5 max-lg:hidden">
        {editing ? (
          <DecisionButtons
            editing={editing}
            status={attendee.status}
            variant="header"
            onOptimisticDecision={onOptimisticDecision}
          />
        ) : (
          <>
            <Button variant="default" size="sm">
              <CheckIcon className="size-3.5" aria-hidden="true" />
              {t("attendees.actionBar.approve")}
            </Button>
            <Button variant="outline" size="sm">
              <XIcon className="size-3.5 text-text-3" aria-hidden="true" />
              {t("attendees.actionBar.decline")}
            </Button>
          </>
        )}
        <AttendeeActionsMenu briefingUrl={attendee.briefingUrl} />
      </div>
    </header>
  );
};

export const AttendeeDetailMobileActions = ({
  editing,
  status,
  briefingUrl,
  onOptimisticDecision,
}: {
  editing?: AttendeeDetailEditing | undefined;
  status: LifecycleTone;
  briefingUrl: string;
  /** Flips the header badge optimistically; reverts if the mutation rejects. */
  onOptimisticDecision?: ((status: LifecycleTone) => void) | undefined;
}) => {
  const t = useTranslation();
  return (
    <div
      className="hidden shrink-0 items-center gap-2 border-border-2 border-t bg-card px-3.5 py-2.5 max-lg:flex"
      style={{
        // Keep the sticky mobile actions clear of the iOS home indicator.
        paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))",
      }}
    >
      {editing ? (
        <DecisionButtons
          editing={editing}
          status={status}
          variant="mobile"
          onOptimisticDecision={onOptimisticDecision}
        />
      ) : (
        <>
          <Button variant="default" size="sm" className="flex-1">
            <CheckIcon className="size-3.5" aria-hidden="true" />
            {t("attendees.actionBar.approve")}
          </Button>
          <Button variant="outline" size="sm" className="flex-1">
            <XIcon className="size-3.5 text-text-3" aria-hidden="true" />
            {t("attendees.actionBar.decline")}
          </Button>
        </>
      )}
      <AttendeeActionsMenu briefingUrl={briefingUrl} />
    </div>
  );
};
