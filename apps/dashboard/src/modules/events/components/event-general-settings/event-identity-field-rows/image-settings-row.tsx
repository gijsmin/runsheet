import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import { EventImageControl } from "@/modules/events/components/event-image-control";

export const EventImageSettingsRow = ({
  disabled,
  eventId,
  eventName,
  imageUrl,
}: {
  disabled: boolean;
  eventId: string;
  eventName: string;
  imageUrl: string | null | undefined;
}) => {
  const t = useTranslation();
  return (
    <SettingsPanelRow controlFirstOnMobile>
      <SettingsPanelRowContent>
        <SettingsPanelRowLabel>
          {t("events.settings.general.identity.image.label")}
        </SettingsPanelRowLabel>
        <SettingsPanelRowDescription>
          {t("events.settings.general.identity.image.helper")}
        </SettingsPanelRowDescription>
      </SettingsPanelRowContent>
      <SettingsPanelRowControl>
        <EventImageControl
          eventId={eventId}
          eventName={eventName}
          imageUrl={imageUrl}
          readOnly={disabled}
        />
      </SettingsPanelRowControl>
    </SettingsPanelRow>
  );
};
