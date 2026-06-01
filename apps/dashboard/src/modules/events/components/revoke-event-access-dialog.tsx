import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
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
import { useEffect, useState } from "react";
import { coerceAppError } from "@/lib/app-error";
import type { EventMembershipRecord } from "@/modules/events/api/use-event-memberships-query";
import { formatUserName } from "@/modules/events/components/event-membership-row";
import { mapEventMembershipSettingsError } from "@/modules/events/lib/event-membership-error-map";

type RevokeEventAccessDialogProps = {
  open: boolean;
  membership: EventMembershipRecord | null;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (membership: EventMembershipRecord) => Promise<void>;
};

export const RevokeEventAccessDialog = ({
  open,
  membership,
  busy,
  onOpenChange,
  onSubmit,
}: RevokeEventAccessDialogProps) => {
  const t = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const name = membership
    ? formatUserName(membership.workspaceMember.user)
    : "";

  useEffect(() => {
    if (!open) {
      setSubmitting(false);
      setErrorKey(null);
    }
  }, [open]);

  const submit = async () => {
    if (!membership || busy || submitting) return;
    setSubmitting(true);
    setErrorKey(null);
    try {
      await onSubmit(membership);
      onOpenChange(false);
    } catch (caught) {
      setErrorKey(mapEventMembershipSettingsError(coerceAppError(caught)));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-5 sm:max-w-md">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="text-sm font-semibold leading-5">
            {t("events.settings.memberships.revokeDialog.title")}
          </DialogTitle>
          <DialogDescription className="text-xs leading-5 text-text-2">
            {t("events.settings.memberships.revokeDialog.body", { name })}
          </DialogDescription>
        </DialogHeader>
        {errorKey ? (
          <AlertMessage size="sm" title={t(errorKey)}>
            {t("events.settings.memberships.errors.correctAndRetry")}
          </AlertMessage>
        ) : null}
        <DialogFooter className="gap-2 border-border-1 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={!membership || submitting}
            onClick={submit}
          >
            {submitting ? <Spinner data-icon="inline-start" /> : null}
            {t("events.settings.memberships.revokeDialog.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
