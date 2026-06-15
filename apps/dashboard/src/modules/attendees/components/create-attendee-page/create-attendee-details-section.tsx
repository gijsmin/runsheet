import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon } from "lucide-react";
import { type Dispatch, useMemo, useState } from "react";
import {
  BlockHeader,
  Surface,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-page-blocks";
import { FieldControl } from "@/modules/attendees/components/attendee-field-editor/field-control";
import type {
  FieldValueAction,
  FieldValueErrors,
  FieldValueState,
} from "@/modules/attendees/lib/attendee-form-model";
import { splitCustomFields } from "@/modules/attendees/lib/create-attendee-staging";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/**
 * Attendee details (configured custom fields for the selected guestlist).
 * Required/sticky fields show by default; the rest hide behind `+ {label}`
 * chips. Data-driven from the guestlist's ACTIVE fields — never hardcoded. The
 * section hides entirely when the guestlist has no custom fields.
 */
export const CreateAttendeeDetailsSection = ({
  guestlistName,
  activeFields,
  values,
  errors,
  disabled,
  dispatch,
}: {
  guestlistName: string;
  activeFields: readonly CustomFieldRecord[];
  values: FieldValueState;
  errors: FieldValueErrors;
  disabled: boolean;
  dispatch: Dispatch<FieldValueAction>;
}) => {
  const t = useTranslation();
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());

  const { quick, optional } = useMemo(
    () => splitCustomFields(activeFields),
    [activeFields],
  );

  if (activeFields.length === 0) return null;

  const shownOptional = optional.filter((field) => revealed.has(field.id));
  const hiddenOptional = optional.filter((field) => !revealed.has(field.id));
  const shownFields = [...quick, ...shownOptional];

  const reveal = (id: string) =>
    setRevealed((current) => new Set(current).add(id));
  const revealAll = () =>
    setRevealed(new Set(optional.map((field) => field.id)));

  return (
    <section className="w-full min-w-0">
      <BlockHeader
        title={t("attendees.create.detailsTitle")}
        action={
          <span className="text-or text-text-3">
            {t("attendees.create.configuredFor", { guestlist: guestlistName })}
          </span>
        }
      />
      <Surface>
        <div className="p-3.5">
          {shownFields.length > 0 ? (
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {shownFields.map((field) => (
                <FieldControl
                  key={field.id}
                  field={field}
                  value={values[field.id] ?? null}
                  error={errors[field.id]}
                  disabled={disabled}
                  dispatch={dispatch}
                />
              ))}
            </div>
          ) : null}

          {hiddenOptional.length > 0 ? (
            <div
              className={cn(
                "flex flex-wrap items-center gap-2",
                shownFields.length > 0 && "mt-3",
              )}
            >
              {hiddenOptional.map((field) => (
                <button
                  key={field.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => reveal(field.id)}
                  aria-label={t("attendees.create.addFieldAria", {
                    label: field.label,
                  })}
                  className="inline-flex items-center gap-1 rounded-full border border-border-2 px-2.5 py-1 text-text-2 text-xs hover:bg-hover disabled:opacity-50"
                >
                  <PlusIcon className="size-3" aria-hidden="true" />
                  {field.label}
                </button>
              ))}
              <button
                type="button"
                disabled={disabled}
                onClick={revealAll}
                className="px-1 py-1 font-medium text-brand text-xs hover:text-brand-hover disabled:opacity-50"
              >
                {t("attendees.overview.showAllFields")}
              </button>
            </div>
          ) : null}
        </div>
      </Surface>
    </section>
  );
};
