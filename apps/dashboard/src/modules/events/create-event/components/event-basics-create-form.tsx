import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import type { ReactNode } from "react";
import { useId } from "react";
import { EventBasicsSection } from "@/modules/events/components/event-basics-section";
import { EventTimezoneSelect } from "@/modules/events/components/event-timezone-field";
import type { CreateEventFormState } from "../types";

type EventBasicsCreateFormProps = {
  form: CreateEventFormState;
  patch: (next: Partial<CreateEventFormState>) => void;
};

/**
 * Create-event "Event basics" form. Buffers a draft (no per-field commit) and
 * reuses the shared `EventBasicsSection` card chrome plus the `SettingsPanelRow`
 * primitives, so the basics field rendering matches Settings → General instead
 * of a bespoke card.
 */
export const EventBasicsCreateForm = ({
  form,
  patch,
}: EventBasicsCreateFormProps) => {
  const t = useTranslation();
  const headingId = useId();
  const nameId = useId();
  const descriptionId = useId();
  const locationId = useId();
  const timezoneId = useId();

  return (
    <EventBasicsSection
      headingId={headingId}
      title={t("events.create.basics.title")}
      description={t("events.create.basics.helper")}
    >
      <BasicsField
        id={nameId}
        label={t("events.create.basics.name.label")}
        help={t("events.create.basics.name.help")}
        controlClassName="md:max-w-55"
      >
        <Input
          id={nameId}
          value={form.name}
          onChange={(event) => patch({ name: event.currentTarget.value })}
          placeholder={t("events.create.basics.name.placeholder")}
        />
      </BasicsField>

      <BasicsField
        id={descriptionId}
        label={t("events.create.basics.description.label")}
        help={t("events.create.basics.description.help")}
      >
        <Textarea
          id={descriptionId}
          rows={3}
          value={form.description}
          onChange={(event) =>
            patch({ description: event.currentTarget.value })
          }
          placeholder={t("events.create.basics.description.placeholder")}
          className="resize-y text-xs"
        />
      </BasicsField>

      <BasicsField
        id={locationId}
        label={t("events.create.basics.location.label")}
        help={t("events.create.basics.location.help")}
      >
        <Input
          id={locationId}
          value={form.location}
          onChange={(event) => patch({ location: event.currentTarget.value })}
          placeholder={t("events.create.basics.location.placeholder")}
        />
      </BasicsField>

      <BasicsField
        id={timezoneId}
        label={t("events.create.basics.timezone.label")}
        help={t("events.create.basics.timezone.help")}
        controlClassName="md:max-w-55"
      >
        <EventTimezoneSelect
          id={timezoneId}
          value={form.timezone}
          onValueChange={(timezone) => patch({ timezone })}
        />
      </BasicsField>
    </EventBasicsSection>
  );
};

const BasicsField = ({
  id,
  label,
  help,
  controlClassName,
  children,
}: {
  id: string;
  label: string;
  help: string;
  controlClassName?: string;
  children: ReactNode;
}) => (
  <SettingsPanelRow>
    <SettingsPanelRowContent>
      <SettingsPanelRowLabel htmlFor={id}>{label}</SettingsPanelRowLabel>
      <SettingsPanelRowDescription>{help}</SettingsPanelRowDescription>
    </SettingsPanelRowContent>
    <SettingsPanelRowControl controlClassName={controlClassName}>
      {children}
    </SettingsPanelRowControl>
  </SettingsPanelRow>
);
