import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckCircleIcon, MailQuestionIcon, XCircleIcon } from "lucide-react";
import { useId, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Controller } from "react-hook-form";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import { useCancelEmailChange } from "@/modules/account/api/use-cancel-email-change";
import type { Viewer } from "@/modules/account/api/use-viewer";
import type { ProfileFormValues } from "@/modules/account/hooks/use-profile-form";
import { mapCancelEmailChangeError } from "@/modules/account/lib/account-error-map";
import { getActivePendingEmailChange } from "@/modules/account/lib/email-change-pending";

type Props = {
  form: UseFormReturn<ProfileFormValues>;
  viewer: Viewer;
};

/**
 * Editable email row. Dirty edits show the neutral verification notice and
 * suppress the verified badge and the pending-change banner. When pristine,
 * the verified badge renders and any active `pendingEmailChange` surfaces
 * inline with a cancel CTA. There is no "send verification" CTA here — the
 * `_app` route guard redirects unverified viewers to the verify-email screen,
 * so `viewer.emailVerifiedAt` is normally set when this row renders; the badge
 * still null-guards it defensively.
 */
export const EmailField = ({ form, viewer }: Props) => {
  const t = useTranslation();
  const inputId = useId();
  const noticeId = `${inputId}-notice`;
  const errorId = `${inputId}-error`;
  const [cancelError, setCancelError] = useState<string | null>(null);
  const { fetching: cancelFetching, cancelEmailChange } =
    useCancelEmailChange();
  const pending = getActivePendingEmailChange(viewer.pendingEmailChange);

  const onCancelPending = async () => {
    setCancelError(null);
    try {
      await cancelEmailChange();
      toast.success(t("account.profile.email.change.cancelSuccessToast"));
    } catch (err) {
      setCancelError(t(mapCancelEmailChangeError(coerceAppError(err))));
    }
  };

  const expiresAtLabel = pending
    ? new Date(pending.expiresAt).toLocaleString()
    : null;

  return (
    <Controller
      control={form.control}
      name="email"
      render={({ field, fieldState }) => {
        const emailDirty = form.formState.dirtyFields.email === true;
        return (
          <Field data-invalid={fieldState.invalid}>
            <div className="flex items-center justify-between gap-3">
              <FieldLabel htmlFor={inputId}>
                {t("account.profile.email.label")}
              </FieldLabel>
              {!emailDirty && viewer.emailVerifiedAt != null ? (
                <Badge
                  variant="secondary"
                  aria-label={t("account.profile.verified.badgeAriaLabel")}
                  className="bg-status-green-soft text-status-green-fg"
                >
                  <CheckCircleIcon
                    data-icon="inline-start"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    {t("account.profile.verified.badgeLabel")}
                  </span>
                </Badge>
              ) : null}
            </div>
            <Input
              {...field}
              id={inputId}
              type="email"
              size="sm"
              autoComplete="email"
              aria-invalid={fieldState.invalid}
              aria-describedby={
                [
                  emailDirty ? noticeId : undefined,
                  fieldState.error?.message ? errorId : undefined,
                ]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
            />

            <div
              aria-hidden={!emailDirty}
              className={cn(
                "overflow-hidden transition-[max-height] duration-200 ease-[cubic-bezier(0.32,0.72,0.34,1)]",
                emailDirty ? "max-h-32" : "max-h-0",
              )}
            >
              <div
                className={cn(
                  "transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0.34,1)]",
                  emailDirty ? "translate-y-0" : "-translate-y-full",
                )}
              >
                <AlertMessage
                  tone="neutral"
                  size="sm"
                  role="status"
                  id={noticeId}
                >
                  {t("account.profile.email.pendingChangeNotice")}
                </AlertMessage>
              </div>
            </div>

            {fieldState.error?.message ? (
              <FieldError id={errorId}>{fieldState.error.message}</FieldError>
            ) : null}

            {!emailDirty && pending ? (
              <AlertMessage
                tone="warning"
                size="sm"
                role="status"
                icon={
                  <MailQuestionIcon
                    className="mt-0.5 size-3.5 shrink-0 text-status-yellow-fg"
                    aria-hidden="true"
                  />
                }
                action={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={cancelFetching}
                    onClick={onCancelPending}
                    className="w-full sm:w-auto"
                  >
                    {cancelFetching ? (
                      <>
                        <Spinner data-icon="inline-start" />
                        {t("account.profile.email.change.cancellingCta")}
                      </>
                    ) : (
                      <>
                        <XCircleIcon
                          data-icon="inline-start"
                          aria-hidden="true"
                        />
                        {t("account.profile.email.change.cancelCta")}
                      </>
                    )}
                  </Button>
                }
              >
                {t("account.profile.email.change.pendingStatus", {
                  newEmail: pending.newEmail,
                })}{" "}
                {expiresAtLabel ? (
                  <span className="text-text-3">
                    {t("account.profile.email.change.pendingExpiresAt", {
                      expiresAt: expiresAtLabel,
                    })}
                  </span>
                ) : null}
              </AlertMessage>
            ) : null}
            {!emailDirty && cancelError ? (
              <FieldError>{cancelError}</FieldError>
            ) : null}
          </Field>
        );
      }}
    />
  );
};
