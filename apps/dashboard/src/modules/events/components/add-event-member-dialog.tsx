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
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@runsheet/ui/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { InputGroupAddon } from "@runsheet/ui/components/ui/input-group";
import { Label } from "@runsheet/ui/components/ui/label";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { useEffect, useState } from "react";
import { coerceAppError } from "@/lib/app-error";
import type {
  EventMemberOption,
  EventRoleOption,
} from "@/modules/events/api/use-event-membership-options";
import { RoleSelectField } from "@/modules/events/components/event-membership-role-select-field";
import { formatUserName } from "@/modules/events/components/event-membership-row";
import { formatMemberOption } from "@/modules/events/lib/event-membership-display";
import { mapEventMembershipSettingsError } from "@/modules/events/lib/event-membership-error-map";

type AddEventMemberDialogProps = {
  open: boolean;
  members: readonly EventMemberOption[];
  rolesForMember: (memberId: string) => readonly EventRoleOption[];
  busy: boolean;
  loadingOptions: boolean;
  optionsError: unknown;
  onOpenChange: (open: boolean) => void;
  onSubmit: (memberId: string, roleId: string) => Promise<void>;
};

export const AddEventMemberDialog = ({
  open,
  members,
  rolesForMember,
  busy,
  loadingOptions,
  optionsError,
  onOpenChange,
  onSubmit,
}: AddEventMemberDialogProps) => {
  const t = useTranslation();
  const [memberId, setMemberId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);

  const selectedMember =
    members.find((member) => member.id === memberId) ?? null;
  const selectedMemberName = selectedMember
    ? formatUserName(selectedMember.user)
    : "";
  const roleOptions = memberId ? rolesForMember(memberId) : [];
  const canSubmit = Boolean(memberId && roleId) && !busy && !submitting;
  const loading = loadingOptions && members.length === 0;

  useEffect(() => {
    if (!open) {
      setMemberId("");
      setRoleId("");
      setSubmitting(false);
      setErrorKey(null);
    }
  }, [open]);

  const optionErrorKey = optionsError
    ? mapEventMembershipSettingsError(coerceAppError(optionsError))
    : null;

  const submit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setErrorKey(null);
    try {
      await onSubmit(memberId, roleId);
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
            {t("events.settings.memberships.addDialog.title")}
          </DialogTitle>
          <DialogDescription className="text-text-2 text-xs leading-5">
            {t("events.settings.memberships.addDialog.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 px-5 pb-5">
          {optionErrorKey ? (
            <AlertMessage size="sm" title={t(optionErrorKey)}>
              {t("events.settings.memberships.errors.retryLater")}
            </AlertMessage>
          ) : null}
          {errorKey ? (
            <AlertMessage size="sm" title={t(errorKey)}>
              {t("events.settings.memberships.errors.correctAndRetry")}
            </AlertMessage>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="event-add-member-member">
              {t("events.settings.memberships.addDialog.memberLabel")}
            </Label>
            <Combobox
              items={members}
              value={selectedMember}
              disabled={busy || submitting || loading}
              itemToStringLabel={formatMemberOption}
              itemToStringValue={(member) => member.id}
              isItemEqualToValue={(item, value) => item.id === value.id}
              onValueChange={(next) => {
                setMemberId(next?.id ?? "");
                setRoleId("");
                setErrorKey(null);
              }}
            >
              <ComboboxInput
                id="event-add-member-member"
                showClear
                placeholder={
                  loading
                    ? t("events.settings.memberships.loadingOptions")
                    : t(
                        "events.settings.memberships.addDialog.memberPlaceholder",
                      )
                }
                aria-invalid={Boolean(errorKey)}
              >
                {selectedMember ? (
                  <InputGroupAddon align="inline-start">
                    <Avatar
                      role="img"
                      aria-label={selectedMemberName}
                      size="sm"
                    >
                      <AvatarImage
                        src={selectedMember.user.avatar?.url ?? undefined}
                        alt=""
                      />
                      <AvatarFallback
                        style={seedToColors(selectedMember.user.id)}
                      >
                        {getAvatarInitials(selectedMemberName)}
                      </AvatarFallback>
                    </Avatar>
                  </InputGroupAddon>
                ) : null}
              </ComboboxInput>
              <ComboboxContent>
                <ComboboxEmpty>
                  {t("events.settings.memberships.addDialog.memberEmpty")}
                </ComboboxEmpty>
                <ComboboxList>
                  {(member: EventMemberOption) => {
                    const memberName = formatUserName(member.user);

                    return (
                      <ComboboxItem key={member.id} value={member}>
                        <Avatar role="img" aria-label={memberName}>
                          <AvatarImage
                            src={member.user.avatar?.url ?? undefined}
                            alt=""
                          />
                          <AvatarFallback style={seedToColors(member.user.id)}>
                            {getAvatarInitials(memberName)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="min-w-0">
                          <span className="block truncate font-medium">
                            {memberName}
                          </span>
                          <span className="block truncate text-xs text-text-3">
                            {member.user.email}
                          </span>
                        </span>
                      </ComboboxItem>
                    );
                  }}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </div>

          <RoleSelectField
            id="event-add-member-role"
            label={t("events.settings.memberships.addDialog.roleLabel")}
            placeholder={t(
              "events.settings.memberships.addDialog.rolePlaceholder",
            )}
            value={roleId}
            roles={roleOptions}
            disabled={!selectedMember || busy || submitting}
            invalid={Boolean(errorKey)}
            onValueChange={(nextRoleId) => {
              setRoleId(nextRoleId);
              setErrorKey(null);
            }}
          />
        </div>

        <DialogFooter className="items-center gap-3 border-border-1 border-t bg-surface-2 px-5 py-3 sm:justify-between">
          <p className="max-w-xs text-text-3 text-xxs leading-5">
            {t("events.settings.memberships.implicitAccessNote")}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="button" disabled={!canSubmit} onClick={submit}>
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              {t("events.settings.memberships.addDialog.submit")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
