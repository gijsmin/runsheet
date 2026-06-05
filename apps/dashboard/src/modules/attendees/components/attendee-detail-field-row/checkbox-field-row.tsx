import { useTranslation } from "@runsheet/i18n";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { cn } from "@runsheet/ui/lib/utils";
import { useId, useState } from "react";
import { toast } from "sonner";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import { fieldPlaceholder } from "@/modules/attendees/components/attendee-detail-field-row/helpers";
import { InlineEditableField } from "@/modules/attendees/components/inline-editable-field";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/** Inline checkbox row: read shows Yes/placeholder; clicking toggles + saves. */
export const CheckboxFieldRow = ({
  field,
  checked,
  readOnly,
  commit,
}: {
  field: CustomFieldRecord;
  checked: boolean;
  readOnly: boolean;
  commit: (value: boolean) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const controlId = useId();
  const [pending, setPending] = useState(false);

  const toggle = (next: boolean) => {
    if (next === checked) return;
    setPending(true);
    void commit(next)
      .catch((error) => {
        toast.error(t(getSafeAppErrorMessageKey(coerceAppError(error))));
      })
      .finally(() => setPending(false));
  };

  return (
    <InlineEditableField
      label={field.label}
      required={field.required}
      pending={pending}
    >
      {readOnly ? (
        <p
          className={cn(
            "-mx-2 px-2 py-1 text-left text-xs leading-5",
            checked ? "text-text-1" : "text-text-3",
          )}
        >
          {checked
            ? t("attendees.fields.checkboxYes")
            : fieldPlaceholder(t, field)}
        </p>
      ) : (
        <label
          htmlFor={controlId}
          className="-mx-2 flex h-7 cursor-pointer items-center gap-2 px-2 text-text-1 text-xs"
        >
          <Checkbox
            id={controlId}
            checked={checked}
            disabled={pending}
            aria-label={field.label}
            onCheckedChange={(next) => toggle(next === true)}
          />
          <span>{t("attendees.fields.checkboxYes")}</span>
        </label>
      )}
    </InlineEditableField>
  );
};
