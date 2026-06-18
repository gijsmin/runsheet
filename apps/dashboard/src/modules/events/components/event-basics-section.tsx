import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import {
  SettingsPanel,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { ArchiveIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Presentational "Event basics" card: the card header, an optional read-only
 * archived notice inlined at the top of the card, and the basics field rows as
 * children. Carries no form or commit logic — the consuming wrapper owns that
 * (settings commits per field on blur; the create flow buffers a draft), so the
 * same card is reusable across Settings → General and the create-event flow.
 */
export const EventBasicsSection = ({
  headingId,
  archived = false,
  children,
}: {
  headingId: string;
  archived?: boolean;
  children: ReactNode;
}) => {
  const t = useTranslation();
  return (
    <SettingsPanel aria-labelledby={headingId}>
      <SettingsPanelHeader>
        <SettingsPanelTitle id={headingId}>
          {t("events.settings.general.identity.title")}
        </SettingsPanelTitle>
      </SettingsPanelHeader>

      {archived ? (
        <AlertMessage
          role="status"
          tone="warning"
          size="sm"
          icon={<ArchiveIcon aria-hidden="true" className="size-4 shrink-0" />}
        >
          {t("events.settings.general.status.archivedNotice")}
        </AlertMessage>
      ) : null}

      <SettingsPanelGroup>{children}</SettingsPanelGroup>
    </SettingsPanel>
  );
};
