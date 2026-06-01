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
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  InlineEditableField,
  InlineEditableSelect,
  InlineEditableText,
} from "@/modules/attendees/components/inline-editable-field";
import {
  buildCustomFieldValueSet,
  customFieldInputString,
  customFieldInputType,
  customFieldValueEquals,
  formatCustomFieldDisplay,
  isTextLikeField,
  validateCustomFieldValue,
} from "@/modules/attendees/lib/attendee-detail-fields";
import {
  type CustomFieldValueEntry,
  type FieldValue,
  parseFieldOptions,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

type AttendeeDetailFieldRowProps = {
  field: CustomFieldRecord;
  /** The stored value for this field (already coerced to the editor shape). */
  value: FieldValue;
  /** All active fields (needed to rebuild the full value-set on commit). */
  activeFields: readonly CustomFieldRecord[];
  /** Stored value for every active field id (to preserve siblings on commit). */
  storedById: ReadonlyMap<string, FieldValue>;
  readOnly: boolean;
  /** Persists the full value-set with this field changed. */
  commit: (entries: CustomFieldValueEntry[]) => Promise<unknown>;
};

/**
 * One read-first quick-field row for a guestlist custom field (USER-DIRECTED
 * REFACTOR). Reads as plain text by default; clicking the value enters per-field
 * inline edit. Text/email/phone/number/date and select reuse the inline-edit
 * primitives; checkbox toggles inline; multi-select edits in a popover. Every
 * commit rebuilds the FULL value-set (this field changed, siblings preserved)
 * and persists via `setAttendeeCustomFieldValues`. Values for fields not on the
 * current guestlist never reach this row (the container filters to active fields).
 */
export const AttendeeDetailFieldRow = ({
  field,
  value,
  activeFields,
  storedById,
  readOnly,
  commit,
}: AttendeeDetailFieldRowProps) => {
  const t = useTranslation();
  const commitValue = (next: FieldValue) =>
    commit(buildCustomFieldValueSet(activeFields, storedById, field.id, next));
  const placeholder = fieldPlaceholder(t, field);

  if (isTextLikeField(field.type) || field.type === "LONG_TEXT") {
    return (
      <InlineEditableText<FieldValue>
        label={field.label}
        required={field.required}
        readOnly={readOnly}
        value={customFieldInputString(value) || null}
        storedValue={value}
        equals={customFieldValueEquals}
        type={customFieldInputType(field.type)}
        inputMode={field.type === "NUMBER" ? "decimal" : undefined}
        multiline={field.type === "LONG_TEXT"}
        placeholder={placeholder}
        validate={(draft) => validateCustomFieldValue(field, draft)}
        commit={(next) => commitValue(next)}
      />
    );
  }

  if (field.type === "SELECT") {
    const options = parseFieldOptions(field.options);
    return (
      <InlineEditableSelect
        label={field.label}
        required={field.required}
        readOnly={readOnly}
        value={typeof value === "string" ? value : null}
        options={options}
        placeholder={placeholder}
        validate={(draft) => selectValidator(field, draft)}
        commit={(next) => commitValue(next)}
      />
    );
  }

  if (field.type === "CHECKBOX") {
    return (
      <CheckboxFieldRow
        field={field}
        checked={value === true}
        readOnly={readOnly}
        commit={(next) => commitValue(next)}
      />
    );
  }

  // MULTI_SELECT
  return (
    <MultiSelectFieldRow
      field={field}
      value={Array.isArray(value) ? value : []}
      readOnly={readOnly}
      commit={(next) => commitValue(next)}
    />
  );
};

/**
 * Empty-field placeholder for a custom field. Optional fields read "Add {label}"
 * (e.g. "Add phone"); required fields keep the plain "Add" prompt. Mirrors the
 * core-field placeholders in the Overview tab.
 */
const fieldPlaceholder = (
  t: ReturnType<typeof useTranslation>,
  field: CustomFieldRecord,
): string =>
  field.required
    ? t(PLACEHOLDER_REQUIRED)
    : t("attendees.overview.addField", { label: field.label });

const PLACEHOLDER_REQUIRED = "attendees.overview.addRequired" as const;

/**
 * SELECT-field validator narrowed to the inline-select value type. A SELECT
 * normalizes to an option value or `null`, so the shared `FieldValue` validator's
 * success value is always `string | null` here.
 */
const selectValidator = (
  field: CustomFieldRecord,
  draft: string | null,
): { ok: true; value: string | null } | { ok: false; errorKey: string } => {
  const result = validateCustomFieldValue(field, draft);
  if (!result.ok) return result;
  return {
    ok: true,
    value: typeof result.value === "string" ? result.value : null,
  };
};

/** Inline checkbox row: read shows Yes/placeholder; clicking toggles + saves. */
const CheckboxFieldRow = ({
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
    <InlineEditableField label={field.label} required={field.required}>
      {readOnly ? (
        <p
          className={cn(
            "px-2 py-1 text-left text-xs leading-5",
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
          className="flex h-7 cursor-pointer items-center gap-2 px-2 text-text-1 text-xs"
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

/** Inline multi-select row: read shows the joined labels; clicking opens a checkbox popover that saves on close. */
const MultiSelectFieldRow = ({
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
  // Persist runs exactly once per open session (close fires from Done + base-ui).
  const persistedRef = useRef(false);

  const display = formatCustomFieldDisplay(field, [...value], {
    checkboxYes: t("attendees.fields.checkboxYes"),
    multiSelectSeparator: t("attendees.overview.multiSelectSeparator"),
  });
  const editLabel = t("attendees.overview.editFieldAria", {
    field: field.label,
  });

  // Closes the popover and persists the draft once (Done button + base-ui both
  // route through here; the ref dedupes the close that fires from both).
  const close = () => {
    setOpen(false);
    if (persistedRef.current) return;
    persistedRef.current = true;
    if (customFieldValueEquals([...draft], [...value])) return;
    setPending(true);
    void commit(draft)
      .catch((error) => {
        toast.error(t(getSafeAppErrorMessageKey(coerceAppError(error))));
      })
      .finally(() => setPending(false));
  };

  return (
    <InlineEditableField label={field.label} required={field.required}>
      {readOnly ? (
        <p
          className={cn(
            "px-2 py-1 text-left text-xs leading-5",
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
                  "group/inline flex w-full min-w-0 items-center justify-start gap-1.5 rounded-md px-2 py-1 text-left text-xs leading-5 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-soft",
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
