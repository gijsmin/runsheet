import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import {
  SettingsPanel,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { useNavigate } from "@tanstack/react-router";
import {
  ArchiveIcon,
  EyeOffIcon,
  type LucideIcon,
  RotateCcwIcon,
} from "lucide-react";
import { useId, useState } from "react";
import { DangerActionButton } from "@/components/form/danger-action-button";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import { useEventLifecycle } from "@/modules/events/api/use-event-lifecycle";
import { useActiveEvent } from "@/modules/events/context/event-context";
import {
  type EventLifecycleAction,
  selectEventLifecycleActions,
} from "@/modules/events/lib/event-lifecycle-actions";

type EventLifecycleActionConfig = {
  Icon: LucideIcon;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
  buttonKey: TranslationKey;
  dialogTitleKey: TranslationKey;
  dialogBodyKey: TranslationKey;
  dialogConfirmKey: TranslationKey;
  dialogSubmittingKey: TranslationKey;
};

const eventLifecycleActionConfig = {
  archive: {
    Icon: ArchiveIcon,
    labelKey: "events.settings.general.dangerZone.archive.label",
    descriptionKey: "events.settings.general.dangerZone.archive.helper",
    buttonKey: "events.settings.general.dangerZone.archive.button",
    dialogTitleKey: "events.settings.general.dangerZone.archive.dialog.title",
    dialogBodyKey: "events.settings.general.dangerZone.archive.dialog.body",
    dialogConfirmKey:
      "events.settings.general.dangerZone.archive.dialog.confirm",
    dialogSubmittingKey:
      "events.settings.general.dangerZone.archive.dialog.submitting",
  },
  restore: {
    Icon: RotateCcwIcon,
    labelKey: "events.settings.general.dangerZone.restore.label",
    descriptionKey: "events.settings.general.dangerZone.restore.helper",
    buttonKey: "events.settings.general.dangerZone.restore.button",
    dialogTitleKey: "events.settings.general.dangerZone.restore.dialog.title",
    dialogBodyKey: "events.settings.general.dangerZone.restore.dialog.body",
    dialogConfirmKey:
      "events.settings.general.dangerZone.restore.dialog.confirm",
    dialogSubmittingKey:
      "events.settings.general.dangerZone.restore.dialog.submitting",
  },
  delete: {
    Icon: EyeOffIcon,
    labelKey: "events.settings.general.dangerZone.delete.label",
    descriptionKey: "events.settings.general.dangerZone.delete.helper",
    buttonKey: "events.settings.general.dangerZone.delete.button",
    dialogTitleKey: "events.settings.general.dangerZone.delete.dialog.title",
    dialogBodyKey: "events.settings.general.dangerZone.delete.dialog.body",
    dialogConfirmKey:
      "events.settings.general.dangerZone.delete.dialog.confirm",
    dialogSubmittingKey:
      "events.settings.general.dangerZone.delete.dialog.submitting",
  },
} satisfies Record<EventLifecycleAction, EventLifecycleActionConfig>;

/** Danger zone actions for event lifecycle operations. */
export const EventDangerZoneSection = () => {
  const t = useTranslation();
  const navigate = useNavigate();
  const rowDescriptionId = useId();
  const { event, workspaceSlug } = useActiveEvent();
  const lifecycle = useEventLifecycle(event.id);
  const [confirmingAction, setConfirmingAction] =
    useState<EventLifecycleAction | null>(null);
  const [dialogErrorKey, setDialogErrorKey] = useState<TranslationKey | null>(
    null,
  );

  const actions = selectEventLifecycleActions({
    status: event.status,
    permissions: event.permissions,
  });

  if (actions.length === 0) return null;

  const closeDialog = () => {
    setConfirmingAction(null);
    setDialogErrorKey(null);
  };

  const handleConfirm = async (action: EventLifecycleAction) => {
    if (lifecycle.fetching) return;
    setDialogErrorKey(null);

    try {
      if (action === "archive") {
        await lifecycle.archive();
        closeDialog();
        return;
      }

      if (action === "restore") {
        await lifecycle.restore();
        closeDialog();
        return;
      }

      await lifecycle.remove();
      await navigate({
        to: "/$workspaceSlug/events",
        params: { workspaceSlug },
        search: { view: "all", sort: "date", dir: "desc" },
        replace: true,
      });
    } catch (caught) {
      setDialogErrorKey(getSafeAppErrorMessageKey(coerceAppError(caught)));
    }
  };

  return (
    <SettingsPanel aria-labelledby="event-danger-zone-heading">
      <SettingsPanelHeader>
        <SettingsPanelTitle
          id="event-danger-zone-heading"
          className="text-status-red-fg"
        >
          {t("events.settings.general.dangerZone.title")}
        </SettingsPanelTitle>
      </SettingsPanelHeader>

      <SettingsPanelGroup variant="danger">
        {actions.map((action) => {
          const config = eventLifecycleActionConfig[action];
          const descriptionId = `${rowDescriptionId}-${action}`;

          return (
            <SettingsPanelRow key={action}>
              <SettingsPanelRowContent>
                <SettingsPanelRowLabel>
                  {t(config.labelKey)}
                </SettingsPanelRowLabel>
                <SettingsPanelRowDescription id={descriptionId}>
                  {t(config.descriptionKey)}
                </SettingsPanelRowDescription>
              </SettingsPanelRowContent>
              <SettingsPanelRowControl className="flex md:justify-end">
                <DangerActionButton
                  icon={config.Icon}
                  label={t(config.buttonKey)}
                  disabled={lifecycle.fetching}
                  describedBy={descriptionId}
                  onClick={() => setConfirmingAction(action)}
                />
              </SettingsPanelRowControl>
            </SettingsPanelRow>
          );
        })}
      </SettingsPanelGroup>

      <EventLifecycleConfirmDialog
        action={confirmingAction}
        eventName={event.name}
        errorKey={dialogErrorKey}
        fetching={lifecycle.fetching}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
        onConfirm={handleConfirm}
      />
    </SettingsPanel>
  );
};

const EventLifecycleConfirmDialog = ({
  action,
  eventName,
  errorKey,
  fetching,
  onOpenChange,
  onConfirm,
}: {
  action: EventLifecycleAction | null;
  eventName: string;
  errorKey: TranslationKey | null;
  fetching: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (action: EventLifecycleAction) => void;
}) => {
  const t = useTranslation();
  if (!action) return null;

  const config = eventLifecycleActionConfig[action];

  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title={t(config.dialogTitleKey)}
      description={t(config.dialogBodyKey, { name: eventName })}
      cancelLabel={t("common.cancel")}
      confirmLabel={t(config.dialogConfirmKey)}
      confirmingLabel={t(config.dialogSubmittingKey)}
      confirming={fetching}
      tone={action === "restore" ? "default" : "destructive"}
      onConfirm={() => onConfirm(action)}
    >
      {errorKey ? (
        <p className="text-xs leading-5 text-destructive" role="alert">
          {t(errorKey)}
        </p>
      ) : null}
    </ConfirmDialog>
  );
};
