import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { cn } from "@runsheet/ui/lib/utils";
import { type KeyboardEvent, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  InlineEditTrigger,
  useInlineEdit,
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

const DISPLAY_LABELS = { checkboxYes: "Yes", multiSelectSeparator: ", " };
const EMPTY_PLACEHOLDER = "—";
const SELECT_CLEAR = "__inline_clear__";

/** Two-column row (label + full-width value); dividers/height match `PropRow`. */
const ROW_CLASS =
  "grid min-h-8.5 grid-cols-[140px_1fr] items-center gap-2.5 py-0.5 pr-2 pl-3.5 [&+&]:border-border-1 [&+&]:border-t max-[900px]:grid-cols-[108px_1fr] max-[900px]:gap-2";

// Read affordance: a transparent box that reveals a gray hairline border when
// the row is hovered (the field "outlines" itself), and fills full-width.
const READ_CLASS =
  "h-7 w-full rounded-md border border-transparent px-1.5 text-xs group-hover/row:border-border-2";
// Editing keeps the ui field's brand focus border but trims the halo from 3px
// to 2px; invalid keeps the red border + soft red ring + the inline message.
const EDIT_INPUT_CLASS =
  "h-7 w-full rounded-md bg-surface-2 px-1.5 text-xs shadow-none focus-visible:ring-2 aria-invalid:ring-2";

type EditableDetailRowProps = {
  /** Row label (the custom field's label). */
  label: string;
  field: CustomFieldRecord;
  value: FieldValue;
  /** All active fields + their stored values, to rebuild the set on commit. */
  activeFields: readonly CustomFieldRecord[];
  storedById: ReadonlyMap<string, FieldValue>;
  /** Persists the full custom-field value set. */
  onCommit: (entries: CustomFieldValueEntry[]) => Promise<unknown>;
  readOnly: boolean;
};

const Label = ({ label }: { label: string }) => (
  <span className="text-text-3 text-xs">{label}</span>
);

const StaticValue = ({ display }: { display: string }) => (
  <span
    className={cn(
      "min-w-0 truncate px-1.5 text-xs",
      display === EMPTY_PLACEHOLDER ? "text-text-3" : "text-foreground",
    )}
  >
    {display}
  </span>
);

/* ------------------------------------------------------- text / number / date */

const TextValueCell = ({
  field,
  value,
  commitValue,
}: {
  field: CustomFieldRecord;
  value: FieldValue;
  commitValue: (next: FieldValue) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } = useInlineEdit<string, FieldValue>({
    value,
    triggerRef,
    toDraft: () => customFieldInputString(value),
    validate: (draft) => validateCustomFieldValue(field, draft),
    equals: customFieldValueEquals,
    commit: commitValue,
  });

  const display =
    formatCustomFieldDisplay(field, value, DISPLAY_LABELS) || EMPTY_PLACEHOLDER;

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      requestRefocus();
      commitNow(state.draft);
    } else if (event.key === "Escape") {
      event.preventDefault();
      requestRefocus();
      cancel();
    }
  };

  if (state.mode === "read") {
    return (
      <InlineEditTrigger
        ref={triggerRef}
        ariaLabel={t("common.inlineEdit.editField", { field: field.label })}
        onClick={beginEdit}
        className={cn(
          READ_CLASS,
          display === EMPTY_PLACEHOLDER ? "text-text-3" : "text-foreground",
        )}
      >
        {display}
      </InlineEditTrigger>
    );
  }

  return (
    <span className="flex w-full min-w-0 flex-col gap-0.5">
      <Input
        size="sm"
        autoFocus
        type={customFieldInputType(field.type)}
        inputMode={field.type === "NUMBER" ? "decimal" : undefined}
        aria-label={field.label}
        aria-invalid={state.errorKey !== null}
        disabled={pending}
        value={state.draft}
        className={EDIT_INPUT_CLASS}
        onChange={(event) => change(event.currentTarget.value)}
        onBlur={() => commitNow(state.draft)}
        onKeyDown={onKeyDown}
      />
      {state.errorKey ? (
        <span role="alert" className="text-destructive text-xxs">
          {t(state.errorKey as TranslationKey)}
        </span>
      ) : null}
    </span>
  );
};

/* --------------------------------------------------------------------- select */

const SelectValueCell = ({
  field,
  value,
  commitValue,
}: {
  field: CustomFieldRecord;
  value: FieldValue;
  commitValue: (next: FieldValue) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const [pending, setPending] = useState(false);
  const options = parseFieldOptions(field.options);
  const selected = typeof value === "string" ? value : null;
  const selectedLabel =
    options.find((option) => option.value === selected)?.label ?? "";

  const run = (next: FieldValue) => {
    if (next === selected) return;
    setPending(true);
    void commitValue(next)
      .catch((error) =>
        toast.error(t(getSafeAppErrorMessageKey(coerceAppError(error)))),
      )
      .finally(() => setPending(false));
  };

  return (
    <Select
      value={selected ?? SELECT_CLEAR}
      disabled={pending}
      onValueChange={(next) => run(next === SELECT_CLEAR ? null : next)}
    >
      <SelectTrigger
        size="sm"
        aria-label={field.label}
        className="h-7 w-full rounded-md border border-transparent bg-transparent px-1.5 text-xs shadow-none transition-colors group-hover/row:border-border-2 focus-visible:border-ring focus-visible:bg-surface-2 focus-visible:ring-2 focus-visible:ring-brand-soft data-[state=open]:border-ring data-[state=open]:bg-surface-2 data-[state=open]:ring-2 data-[state=open]:ring-brand-soft"
      >
        <SelectValue>
          {selectedLabel || (
            <span className="text-text-3">{EMPTY_PLACEHOLDER}</span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {field.required ? null : (
          <SelectItem value={SELECT_CLEAR}>
            {t("common.inlineEdit.clear")}
          </SelectItem>
        )}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

/* ------------------------------------------------------------------- checkbox */

const CheckboxValueCell = ({
  field,
  value,
  commitValue,
}: {
  field: CustomFieldRecord;
  value: FieldValue;
  commitValue: (next: FieldValue) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const controlId = useId();
  const [pending, setPending] = useState(false);
  const checked = value === true;

  const toggle = (next: boolean) => {
    if (next === checked) return;
    setPending(true);
    void commitValue(next)
      .catch((error) =>
        toast.error(t(getSafeAppErrorMessageKey(coerceAppError(error)))),
      )
      .finally(() => setPending(false));
  };

  return (
    <label
      htmlFor={controlId}
      className="flex h-7 w-full cursor-pointer items-center gap-2 px-1.5 text-foreground text-xs"
    >
      <Checkbox
        id={controlId}
        checked={checked}
        disabled={pending}
        aria-label={field.label}
        onCheckedChange={(next) => toggle(next === true)}
      />
      <span>{DISPLAY_LABELS.checkboxYes}</span>
    </label>
  );
};

/* ----------------------------------------------------------------------- row */

/**
 * One attendee-detail row whose value is inline-editable per its custom-field
 * type, rendered in the same grid as the static `PropRow` (so dividers + row
 * height match). Text-like/select/checkbox are editable; long-text + multi-select
 * stay read-only (they would break the single-row cell).
 */
export const EditableDetailRow = ({
  label,
  field,
  value,
  activeFields,
  storedById,
  onCommit,
  readOnly,
}: EditableDetailRowProps) => {
  const commitValue = (next: FieldValue) =>
    onCommit(
      buildCustomFieldValueSet(activeFields, storedById, field.id, next),
    );

  const editable =
    !readOnly &&
    (isTextLikeField(field.type) ||
      field.type === "SELECT" ||
      field.type === "CHECKBOX");

  return (
    <div className={cn(ROW_CLASS, editable && "group/row")}>
      <Label label={label} />
      {editable && isTextLikeField(field.type) ? (
        <TextValueCell field={field} value={value} commitValue={commitValue} />
      ) : editable && field.type === "SELECT" ? (
        <SelectValueCell
          field={field}
          value={value}
          commitValue={commitValue}
        />
      ) : editable && field.type === "CHECKBOX" ? (
        <CheckboxValueCell
          field={field}
          value={value}
          commitValue={commitValue}
        />
      ) : (
        <StaticValue
          display={
            formatCustomFieldDisplay(field, value, DISPLAY_LABELS) ||
            EMPTY_PLACEHOLDER
          }
        />
      )}
    </div>
  );
};
