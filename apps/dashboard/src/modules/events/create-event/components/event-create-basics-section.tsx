import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { EventTimezoneSelect } from "@/modules/events/components/event-timezone-field";
import type { CreateEventFormState } from "../types";
import { SectionPill } from "./section-pill";

type EventCreateBasicsSectionProps = {
  form: CreateEventFormState;
  patch: (next: Partial<CreateEventFormState>) => void;
};

export const EventCreateBasicsSection = ({
  form,
  patch,
}: EventCreateBasicsSectionProps) => {
  const t = useTranslation();
  return (
    <section aria-labelledby="create-event-basics">
      <div className="mb-3 flex flex-wrap items-baseline gap-3 px-0.5">
        <span
          id="create-event-basics"
          className="text-sm font-semibold tracking-tight text-foreground"
        >
          {t("events.create.basics.title")}
        </span>
        <span className="text-xs text-text-3">
          {t("events.create.basics.helper")}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-border-2 bg-surface">
        <BasicsRow
          label={t("events.create.basics.name.label")}
          help={t("events.create.basics.name.help")}
        >
          <Input
            id="create-event-name"
            value={form.name}
            onChange={(event) => patch({ name: event.currentTarget.value })}
            placeholder={t("events.create.basics.name.placeholder")}
            className="md:w-72"
          />
        </BasicsRow>

        <BasicsRow
          label={t("events.create.basics.description.label")}
          labelTag={
            <SectionPill variant="optional">
              {t("events.create.basics.optional")}
            </SectionPill>
          }
          help={t("events.create.basics.description.help")}
          stacked
        >
          <Textarea
            id="create-event-description"
            value={form.description}
            onChange={(event) =>
              patch({ description: event.currentTarget.value })
            }
            placeholder={t("events.create.basics.description.placeholder")}
            rows={2}
          />
        </BasicsRow>

        <BasicsRow
          label={t("events.create.basics.location.label")}
          labelTag={
            <SectionPill variant="optional">
              {t("events.create.basics.optional")}
            </SectionPill>
          }
          help={t("events.create.basics.location.help")}
        >
          <Input
            id="create-event-location"
            value={form.location}
            onChange={(event) => patch({ location: event.currentTarget.value })}
            placeholder={t("events.create.basics.location.placeholder")}
            className="md:w-72"
          />
        </BasicsRow>

        <BasicsRow
          label={t("events.create.basics.timezone.label")}
          help={t("events.create.basics.timezone.help")}
        >
          <div className="md:w-56">
            <EventTimezoneSelect
              id="create-event-timezone"
              value={form.timezone}
              onValueChange={(timezone) => patch({ timezone })}
            />
          </div>
        </BasicsRow>
      </div>
    </section>
  );
};

type BasicsRowProps = {
  label: string;
  help: string;
  labelTag?: React.ReactNode;
  stacked?: boolean;
  children: React.ReactNode;
};

const BasicsRow = ({
  label,
  help,
  labelTag,
  stacked,
  children,
}: BasicsRowProps) => (
  <div
    className={`grid gap-4 px-6 py-4 border-t border-border-1 first:border-t-0 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)] md:items-center md:gap-6 ${
      stacked ? "md:grid-cols-1 md:items-start md:gap-2" : ""
    }`}
  >
    <div>
      <p className="flex items-center gap-2 text-sm font-medium text-foreground">
        {label}
        {labelTag}
      </p>
      <p className="mt-1 max-w-md text-xs text-text-3">{help}</p>
    </div>
    <div className="md:justify-self-end">{children}</div>
  </div>
);
