import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { CopyIcon } from "lucide-react";
import { useState } from "react";
import { useCreateEvent } from "@/modules/events/api/use-create-event";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { CreateEventFooter } from "./components/create-event-footer";
import { CreateEventStatusPill } from "./components/create-event-status-pill";
import { EventBasicsCreateForm } from "./components/event-basics-create-form";
import { EventCreateDatesSection } from "./components/event-create-dates-section";
import { EventCreateGuestlistsSection } from "./components/event-create-guestlists-section";
import { EventCreateItemsSection } from "./components/event-create-items-section";
import { buildCreateEventPayload } from "./create-event-payload";
import { getCreateEventReadiness } from "./create-event-readiness";
import type { CreateEventFormState } from "./types";

type CreateEventPageProps = {
  workspace: ActiveWorkspace;
};

const browserTimezone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

export const CreateEventPage = ({ workspace }: CreateEventPageProps) => {
  const navigate = useNavigate();
  const t = useTranslation();
  const [form, setForm] = useState<CreateEventFormState>({
    name: "",
    description: "",
    location: "",
    timezone: workspace.defaultTimezone ?? browserTimezone(),
    slug: "",
    dates: [],
    guestlists: [],
    items: [],
  });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { fetching, mutate } = useCreateEvent(workspace.id);

  const readiness = getCreateEventReadiness(form);
  const canSubmit = readiness === "ready" || readiness === "items";

  const patch = (next: Partial<CreateEventFormState>) =>
    setForm((current) => ({ ...current, ...next }));

  const submit = async () => {
    setSubmitError(null);
    try {
      const event = await mutate(buildCreateEventPayload(form));
      if (!event) throw new Error(t("events.create.errors.unableToCreate"));
      await navigate({
        to: "/$workspaceSlug/events/$eventSlug",
        params: { workspaceSlug: workspace.slug, eventSlug: event.slug },
        replace: true,
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : t("events.create.errors.unableToCreate"),
      );
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-8 pb-8 md:px-10 md:pt-14 md:pb-16">
      <CreateEventStatusPill readiness={readiness} />

      <header className="mb-8 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
          {t("events.create.title")}
        </h1>
        <span className="flex-1" />
        <Button type="button" variant="outline" size="sm" disabled>
          <CopyIcon aria-hidden="true" />
          {t("events.create.copyFromExisting")}
        </Button>
      </header>

      <div className="flex flex-col gap-10">
        <EventBasicsCreateForm form={form} patch={patch} />
        <EventCreateDatesSection
          rows={form.dates}
          onChange={(dates) => patch({ dates })}
        />
        <EventCreateGuestlistsSection
          rows={form.guestlists}
          onChange={(guestlists) => patch({ guestlists })}
        />
        <EventCreateItemsSection
          dates={form.dates}
          guestlists={form.guestlists}
          rows={form.items}
          onChange={(items) => patch({ items })}
        />
      </div>

      <CreateEventFooter
        readiness={readiness}
        canSubmit={canSubmit}
        fetching={fetching}
        submitError={submitError}
        onSubmit={() => void submit()}
      />
    </div>
  );
};
