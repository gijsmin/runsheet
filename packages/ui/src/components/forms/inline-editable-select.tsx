import { useId, useRef } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  InlineEditableField,
  InlineError,
  ReadValueButton,
  StaticValue,
} from "./inline-edit-shell";
import type { InlineSelectOption, InlineValidator } from "./inline-edit-types";
import { useInlineEdit } from "./use-inline-edit";

type InlineEditableSelectProps = {
  label: string;
  value: string | null;
  placeholder: string;
  required?: boolean | undefined;
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  options: readonly InlineSelectOption[];
  /** Sentinel item shown for optional fields to clear the selection. Defaults to "Clear". */
  clearLabel?: string | undefined;
  /** Accessible label for the read trigger. Defaults to `Edit ${label}`. */
  editLabel?: string | undefined;
  className?: string | undefined;
  /** Inline error shown when `commit` rejects. Defaults to a generic message. */
  commitErrorMessage?: string | undefined;
  mapCommitError?: ((error: unknown) => string | undefined) | undefined;
  validate: InlineValidator<string | null, string | null>;
  commit: (value: string | null) => Promise<unknown>;
  onCommitError?: ((error: unknown, message: string) => void) | undefined;
};

const SELECT_CLEAR = "__inline_clear__";

/**
 * Click-to-edit single-select value. Reads as the selected option's label;
 * clicking opens the select. Selection commits immediately (no blur step) and an
 * unchanged pick is a no-op. Optional fields get a clear sentinel. Copy-as-prop:
 * labels and error messages are props.
 */
export const InlineEditableSelect = ({
  label,
  value,
  placeholder,
  required,
  readOnly,
  disabled,
  options,
  clearLabel = "Clear",
  editLabel,
  className,
  commitErrorMessage = "Couldn't save. Please try again.",
  mapCommitError,
  validate,
  commit,
  onCommitError,
}: InlineEditableSelectProps) => {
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
      commitErrorMessage,
      mapCommitError,
      onCommitError,
    });

  const selectedLabel =
    options.find((option) => option.value === value)?.label ?? "";
  const triggerLabel = editLabel ?? `Edit ${label}`;

  return (
    <InlineEditableField
      label={label}
      required={required}
      pending={pending}
      className={className}
    >
      {readOnly ? (
        <StaticValue display={selectedLabel} placeholder={placeholder} />
      ) : state.mode === "read" ? (
        <ReadValueButton
          display={selectedLabel}
          placeholder={placeholder}
          ariaLabel={triggerLabel}
          controlId={controlId}
          errorId={errorId}
          hasError={state.error !== null}
          disabled={disabled}
          onActivate={beginEdit}
          buttonRef={triggerRef}
        />
      ) : (
        <Select
          open
          value={value ?? SELECT_CLEAR}
          disabled={pending || disabled}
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
            aria-invalid={state.error !== null}
            className="-mx-2 w-full px-2 text-xs"
          >
            <SelectValue>
              {selectedLabel || (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {required ? null : (
              <SelectItem value={SELECT_CLEAR}>{clearLabel}</SelectItem>
            )}
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {state.error ? <InlineError id={errorId} message={state.error} /> : null}
    </InlineEditableField>
  );
};
