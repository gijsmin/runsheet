import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import {
  SettingsPanel,
  SettingsPanelDescription,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { ArchiveIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Presentational "Event basics" card: a titled (and optionally described) card
 * header, an optional read-only archived notice inlined at the top, and the
 * basics field rows as children. Carries no form or commit logic — the consuming
 * wrapper owns that (`EventBasicsSettingsForm` commits per field on blur,
 * `EventBasicsCreateForm` buffers a draft) — so the same card chrome is reused
 * across Settings → General and the create-event flow.
 */
export const EventBasicsSection = ({
  headingId,
  title,
  description,
  archived = false,
  children,
}: {
  headingId: string;
  title: string;
  description?: ReactNode;
  archived?: boolean;
  children: ReactNode;
}) => {
  const t = useTranslation();
  return (
    <SettingsPanel aria-labelledby={headingId}>
      <SettingsPanelHeader>
        <SettingsPanelTitle id={headingId}>{title}</SettingsPanelTitle>
        {description ? (
          <SettingsPanelDescription>{description}</SettingsPanelDescription>
        ) : null}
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
