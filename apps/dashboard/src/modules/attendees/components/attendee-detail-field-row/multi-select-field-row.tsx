import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { PencilIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  fieldPlaceholder,
  multiSelectValueChanged,
} from "@/modules/attendees/components/attendee-detail-field-row/helpers";
import { InlineEditableField } from "@/modules/attendees/components/inline-editable-field";
import { formatCustomFieldDisplay } from "@/modules/attendees/lib/attendee-detail-fields";
import { parseFieldOptions } from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/** Inline multi-select row with a checkbox popover that saves on close. */
export const MultiSelectFieldRow = ({
  field,
  value,
  readOnly,
  commit,
}: {
  field: CustomFieldRecord;
  value: readonly string[];
  readOnly: boolean;
  commit: (value: string[]) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const options = parseFieldOptions(field.options);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([...value]);
  const [pending, setPending] = useState(false);
  const persistedRef = useRef(false);

  const display = formatCustomFieldDisplay(field, [...value], {
    checkboxYes: t("attendees.fields.checkboxYes"),
    multiSelectSeparator: t("attendees.overview.multiSelectSeparator"),
  });
  const editLabel = t("attendees.overview.editFieldAria", {
    field: field.label,
  });

  const close = () => {
    setOpen(false);
    if (persistedRef.current) return;
    persistedRef.current = true;
    if (!multiSelectValueChanged(draft, value)) return;
    setPending(true);
    void commit(draft)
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
            display ? "text-text-1" : "text-text-3",
          )}
        >
          {display || fieldPlaceholder(t, field)}
        </p>
      ) : (
        <Popover
          open={open}
          onOpenChange={(next) => {
            if (next) {
              setDraft([...value]);
              persistedRef.current = false;
              setOpen(true);
            } else {
              close();
            }
          }}
        >
          <PopoverTrigger
            render={
              <button
                type="button"
                aria-label={editLabel}
                className={cn(
                  "group/inline -mx-2 flex w-full min-w-0 items-center justify-start gap-1.5 rounded-md px-2 py-1 text-left text-xs leading-5 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-soft",
                  display ? "text-text-1" : "text-text-3",
                )}
              />
            }
          >
            <span className="min-w-0 break-words">
              {display || fieldPlaceholder(t, field)}
            </span>
            <PencilIcon
              className="size-3 shrink-0 text-text-3 opacity-0 transition-opacity group-hover/inline:opacity-100 group-focus-visible/inline:opacity-100 group-hover/quick-field:opacity-100"
              aria-hidden="true"
            />
          </PopoverTrigger>
          <PopoverContent align="start" className="w-56 p-1">
            <div className="grid">
              {options.map((option) => {
                const optionId = `${field.id}-${option.value}`;
                const selected = draft.includes(option.value);
                return (
                  <label
                    key={option.value}
                    htmlFor={optionId}
                    className="flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-text-1 text-xs hover:bg-hover"
                  >
                    <Checkbox
                      id={optionId}
                      checked={selected}
                      disabled={pending}
                      onCheckedChange={() =>
                        setDraft((current) =>
                          current.includes(option.value)
                            ? current.filter((entry) => entry !== option.value)
                            : [...current, option.value],
                        )
                      }
                    />
                    <span className="truncate">{option.label}</span>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end border-border-1 border-t px-1 pt-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={close}
              >
                {t("attendees.overview.done")}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </InlineEditableField>
  );
};
