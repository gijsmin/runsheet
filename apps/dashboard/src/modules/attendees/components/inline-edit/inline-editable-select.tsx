import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { useId, useRef } from "react";
import type { InlineSelectOption, InlineValidator } from "./inline-edit-types";
import {
  InlineEditableField,
  InlineError,
  PendingHint,
  ReadValueButton,
  StaticValue,
} from "./inline-editable-shell";
import { useInlineEdit } from "./use-inline-edit";

type InlineEditableSelectProps = {
  label: string;
  value: string | null;
  placeholder: string;
  required?: boolean | undefined;
  readOnly?: boolean | undefined;
  options: readonly InlineSelectOption[];
  /** Sentinel item shown for optional fields to clear the selection. */
  clearLabel?: string | undefined;
  className?: string | undefined;
  validate: InlineValidator<string | null, string | null>;
  commit: (value: string | null) => Promise<unknown>;
};

const SELECT_CLEAR = "__inline_clear__";

/**
 * Click-to-edit single-select value. Reads as the selected option's label;
 * clicking opens the select. Selection commits immediately (no blur step) and an
 * unchanged pick is a no-op. Optional fields get a clear sentinel. Used for the
 * guestlist change affordance and `select` custom fields.
 */
export const InlineEditableSelect = ({
  label,
  value,
  placeholder,
  required,
  readOnly,
  options,
  clearLabel,
  className,
  validate,
  commit,
}: InlineEditableSelectProps) => {
  const t = useTranslation();
  const controlId = useId();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { state, beginEdit, cancel, commitNow, pending, requestRefocus } =
    useInlineEdit<string | null, string | null>({
      value,
      triggerRef,
      toDraft: (current) => current,
      validate,
      equals: (next, base) => next === base,
      commit,
    });

  const selectedLabel =
    options.find((option) => option.value === value)?.label ?? "";
  const editLabel = t("attendees.overview.editFieldAria", { field: label });

  return (
    <InlineEditableField
      label={label}
      required={required}
      className={className}
    >
      {readOnly ? (
        <StaticValue display={selectedLabel} placeholder={placeholder} />
      ) : state.mode === "read" ? (
        <ReadValueButton
          display={selectedLabel}
          placeholder={placeholder}
          ariaLabel={editLabel}
          controlId={controlId}
          errorId={errorId}
          hasError={state.errorKey !== null}
          onActivate={beginEdit}
          buttonRef={triggerRef}
        />
      ) : (
        <Select
          open
          value={value ?? SELECT_CLEAR}
          disabled={pending}
          onOpenChange={(open) => {
            // Closing (Escape / click-away) returns to read and refocuses the value.
            if (!open) {
              requestRefocus();
              cancel();
            }
          }}
          onValueChange={(next) => {
            if (next === null) return;
            requestRefocus();
            commitNow(next === SELECT_CLEAR ? null : next);
          }}
        >
          <SelectTrigger
            id={controlId}
            size="sm"
            aria-label={label}
            aria-invalid={state.errorKey !== null}
            className="w-full"
          >
            <SelectValue>
              {selectedLabel || (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {required ? null : (
              <SelectItem value={SELECT_CLEAR}>
                {clearLabel ?? t("attendees.fields.optional")}
              </SelectItem>
            )}
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {pending ? <PendingHint /> : null}
      {state.errorKey ? (
        <InlineError
          id={errorId}
          message={t(state.errorKey as TranslationKey)}
        />
      ) : null}
    </InlineEditableField>
  );
};
