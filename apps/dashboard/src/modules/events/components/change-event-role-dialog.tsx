import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { useEffect, useMemo, useState } from "react";
import { coerceAppError } from "@/lib/app-error";
import { formatUserName } from "@/lib/format-user-name";
import type { EventRoleOption } from "@/modules/events/api/use-event-membership-options";
import type { EventMembershipRecord } from "@/modules/events/api/use-event-memberships-query";
import { RoleSelectField } from "@/modules/events/components/event-membership-role-select-field";
import { EventRolePill } from "@/modules/events/components/event-membership-row";
import { mapEventMembershipSettingsError } from "@/modules/events/lib/event-membership-error-map";
import type { EventRoleChangeRetryPlan } from "@/modules/workspaces/members/lib/event-role-change-plan";

type RoleChangeResult =
  | { kind: "changed" }
  | { kind: "partial-failure"; retryInput: EventRoleChangeRetryPlan };

type ChangeEventRoleDialogProps = {
  open: boolean;
  eventName: string;
  membership: EventMembershipRecord | null;
  roles: readonly EventRoleOption[];
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    membership: EventMembershipRecord,
    roleId: string,
  ) => Promise<RoleChangeResult>;
  onRetryGrant: (input: EventRoleChangeRetryPlan) => Promise<void>;
};

export const ChangeEventRoleDialog = ({
  open,
  eventName,
  membership,
  roles,
  busy,
  onOpenChange,
  onSubmit,
  onRetryGrant,
}: ChangeEventRoleDialogProps) => {
  const t = useTranslation();
  const [roleId, setRoleId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const [retryInput, setRetryInput] = useState<EventRoleChangeRetryPlan | null>(
    null,
  );
  const memberName = membership
    ? formatUserName(membership.workspaceMember.user)
    : "";
  const newRoleOptions = useMemo(
    () => roles.filter((role) => role.id !== membership?.role.id),
    [membership?.role.id, roles],
  );
  const canSubmit = Boolean(membership && roleId) && !busy && !submitting;

  useEffect(() => {
    if (!open) {
      setRoleId("");
      setSubmitting(false);
      setErrorKey(null);
      setRetryInput(null);
    }
  }, [open]);

  const submit = async () => {
    if (!membership || !canSubmit) return;
    setSubmitting(true);
    setErrorKey(null);
    setRetryInput(null);
    try {
      const result = await onSubmit(membership, roleId);
      if (result.kind === "partial-failure") {
        setRetryInput(result.retryInput);
        setErrorKey("events.settings.memberships.errors.partialFailure");
        return;
      }
      onOpenChange(false);
    } catch (caught) {
      setErrorKey(mapEventMembershipSettingsError(coerceAppError(caught)));
    } finally {
      setSubmitting(false);
    }
  };

  const retry = async () => {
    if (!retryInput) return;
    setSubmitting(true);
    setErrorKey(null);
    try {
      await onRetryGrant(retryInput);
      onOpenChange(false);
    } catch (caught) {
      setErrorKey(mapEventMembershipSettingsError(coerceAppError(caught)));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="gap-1.5 px-5 pt-5 pb-4">
          <DialogTitle className="font-semibold text-sm leading-5">
            {t("events.settings.memberships.changeDialog.title")}
          </DialogTitle>
          <DialogDescription className="text-text-2 text-xs leading-5">
            {t("events.settings.memberships.changeDialog.description", {
              name: eventName,
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 px-5 pb-5">
          {errorKey ? (
            <AlertMessage size="sm" title={t(errorKey)}>
              {retryInput
                ? t("events.settings.memberships.errors.retryToFinish")
                : t("events.settings.memberships.errors.correctAndRetry")}
            </AlertMessage>
          ) : null}

          {membership ? (
            <div className="flex min-w-0 items-center gap-3 rounded-lg border border-border-1 bg-surface-2 px-3 py-3">
              <Avatar role="img" aria-label={memberName}>
                <AvatarImage
                  src={membership.workspaceMember.user.avatar?.url ?? undefined}
                  alt=""
                />
                <AvatarFallback
                  style={seedToColors(membership.workspaceMember.user.id)}
                >
                  {getAvatarInitials(memberName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-foreground">
                  {memberName}
                </div>
                <div className="truncate text-text-3 text-xs">
                  {membership.workspaceMember.user.email}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-text-3 text-xs">
                  <EventRolePill role={membership.role} />
                </div>
              </div>
            </div>
          ) : null}

          <RoleSelectField
            id="event-change-member-role"
            label={t("events.settings.memberships.changeDialog.roleLabel")}
            placeholder={t(
              "events.settings.memberships.changeDialog.rolePlaceholder",
            )}
            value={roleId}
            roles={newRoleOptions}
            disabled={!membership || busy || submitting || Boolean(retryInput)}
            invalid={Boolean(errorKey)}
            onValueChange={(nextRoleId) => {
              setRoleId(nextRoleId);
              setErrorKey(null);
            }}
          />
        </div>

        <DialogFooter className="gap-2 border-border-1 border-t bg-surface-2 px-5 py-3">
          <Button
            type="button"
            variant="ghost"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            {t("common.cancel")}
          </Button>
          {retryInput ? (
            <Button type="button" disabled={submitting} onClick={retry}>
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              {t("events.settings.memberships.errors.retry")}
            </Button>
          ) : (
            <Button type="button" disabled={!canSubmit} onClick={submit}>
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              {t("events.settings.memberships.changeDialog.submit")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
