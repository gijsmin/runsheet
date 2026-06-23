import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { cn } from "@runsheet/ui/lib/utils";
import type { ConditionValue } from "@runsheet/validation";
import { Trash2Icon } from "lucide-react";
import { useId } from "react";
import {
  type ConditionDraftRow,
  emptyValueFor,
  isRowComplete,
} from "../lib/condition-draft";
import {
  type ConditionSourceGroup,
  findConditionField,
  findConditionOperator,
} from "../registries/template-condition-catalog";

/** Separator for the composite `source::field` value of the field picker. */
const FIELD_SEP = "::";

/** A small leading marker — accent for a chosen field/value, amber for a row
 *  that still needs attention. */
const Dot = ({ tone }: { tone: "accent" | "warning" }) => (
  <span
    aria-hidden="true"
    className={cn(
      "size-1.5 shrink-0 rounded-full",
      tone === "warning" ? "bg-status-yellow-fg" : "bg-primary",
    )}
  />
);

export const ConditionRow = ({
  row,
  catalog,
  disabled,
  onChange,
  onRemove,
}: {
  row: ConditionDraftRow;
  catalog: ConditionSourceGroup[];
  disabled: boolean;
  onChange: (row: ConditionDraftRow) => void;
  onRemove: () => void;
}) => {
  const t = useTranslation();
  const fieldId = useId();
  const field = findConditionField(catalog, row.source, row.field);
  const operator = findConditionOperator(field, row.operator);
  const fieldKey =
    row.source && row.field ? `${row.source}${FIELD_SEP}${row.field}` : "";
  const incomplete = !isRowComplete(row);

  const selectField = (composite: string | null) => {
    const [source, fieldId] = (composite ?? "").split(FIELD_SEP);
    const next = findConditionField(catalog, source ?? "", fieldId ?? "");
    const firstOperator = next?.operators[0];
    onChange({
      ...row,
      source: source ?? "",
      field: fieldId ?? "",
      operator: firstOperator?.operator ?? "",
      value: firstOperator ? emptyValueFor(firstOperator.valueKind) : null,
    });
  };

  const selectOperator = (value: string | null) => {
    const operatorName = value ?? "";
    const next = findConditionOperator(field, operatorName);
    onChange({
      ...row,
      operator: operatorName,
      value: next ? emptyValueFor(next.valueKind) : null,
    });
  };

  const setValue = (value: ConditionValue) => onChange({ ...row, value });
  const choose = t("templates.conditions.choosePlaceholder");

  // Multi-select operand (assigned-item lists) wraps onto its own line; every
  // other operand stays inline on the row.
  const idListInput =
    operator?.valueKind === "idList" ? (
      field && field.valueOptions.length === 0 ? (
        <p className="text-text-3 text-xs">
          {t("templates.conditions.noOptions")}
        </p>
      ) : (
        <div className="flex max-h-32 w-full flex-col gap-0.5 overflow-y-auto rounded-md border border-border-1 bg-surface p-1">
          {field?.valueOptions.map((option) => {
            const ids = row.value?.kind === "idList" ? row.value.ids : [];
            const checked = ids.includes(option.value);
            return (
              <label
                key={option.value}
                htmlFor={`${fieldId}-${option.value}`}
                className="flex items-center gap-2 rounded px-1.5 py-1 text-sm text-text-1 hover:bg-overlay-item-hover"
              >
                <Checkbox
                  id={`${fieldId}-${option.value}`}
                  checked={checked}
                  disabled={disabled}
                  onCheckedChange={() =>
                    setValue({
                      kind: "idList",
                      ids: checked
                        ? ids.filter((id) => id !== option.value)
                        : [...ids, option.value],
                    })
                  }
                />
                <span className="flex-1">{option.label}</span>
              </label>
            );
          })}
        </div>
      )
    ) : null;

  const inlineValue = () => {
    if (
      !operator ||
      operator.valueKind === "none" ||
      operator.valueKind === "idList"
    )
      return null;
    const { valueKind } = operator;

    if (valueKind === "text") {
      const text = row.value?.kind === "text" ? row.value.text : "";
      return (
        <Input
          size="sm"
          className={cn(
            "min-w-0 flex-1",
            incomplete && "border-status-yellow/50",
          )}
          aria-label={t("templates.conditions.valueAria")}
          placeholder={t("templates.conditions.selectValue")}
          value={text}
          disabled={disabled}
          onChange={(event) =>
            setValue({ kind: "text", text: event.target.value })
          }
        />
      );
    }

    if (field && field.valueOptions.length === 0)
      return (
        <p className="min-w-0 flex-1 text-text-3 text-xs">
          {t("templates.conditions.noOptions")}
        </p>
      );

    const current =
      row.value?.kind === "enum"
        ? row.value.value
        : row.value?.kind === "id"
          ? row.value.id
          : "";
    return (
      <Select
        value={current}
        disabled={disabled}
        onValueChange={(value) =>
          setValue(
            valueKind === "id"
              ? { kind: "id", id: value ?? "" }
              : { kind: "enum", value: value ?? "" },
          )
        }
      >
        <SelectTrigger
          size="sm"
          className={cn(
            "min-w-0 flex-1",
            !current && "border-status-yellow/50",
          )}
          aria-label={t("templates.conditions.valueAria")}
        >
          <SelectValue>
            {(value) => {
              const label = field?.valueOptions.find(
                (option) => option.value === value,
              )?.label;
              return label ? (
                <span className="flex min-w-0 items-center gap-1.5">
                  <Dot tone="accent" />
                  <span className="truncate">{label}</span>
                </span>
              ) : (
                <span className="text-status-yellow-fg">
                  {t("templates.conditions.selectValue")}
                </span>
              );
            }}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {field?.valueOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-lg border px-2 py-1.5",
        incomplete
          ? "border-status-yellow/50 bg-status-yellow-soft"
          : "border-border-1 bg-surface",
      )}
    >
      {/* Field */}
      <Select value={fieldKey} disabled={disabled} onValueChange={selectField}>
        <SelectTrigger
          size="sm"
          className="min-w-0 flex-1"
          aria-label={t("templates.conditions.fieldAria")}
        >
          <SelectValue>
            {() => (
              <span className="flex min-w-0 items-center gap-1.5">
                <Dot tone={incomplete ? "warning" : "accent"} />
                <span className="truncate">{field?.label ?? choose}</span>
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {catalog.map((group) => (
            <SelectGroup key={group.source}>
              <SelectLabel>{group.label}</SelectLabel>
              {group.fields.map((entry) => (
                <SelectItem
                  key={`${entry.source}${FIELD_SEP}${entry.field}`}
                  value={`${entry.source}${FIELD_SEP}${entry.field}`}
                >
                  {entry.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>

      {/* Operator */}
      <Select
        value={row.operator}
        disabled={disabled || !field}
        onValueChange={selectOperator}
      >
        <SelectTrigger
          size="sm"
          className="w-auto min-w-24 shrink-0"
          aria-label={t("templates.conditions.operatorAria")}
        >
          <SelectValue>{() => operator?.label ?? choose}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {field?.operators.map((entry) => (
            <SelectItem key={entry.operator} value={entry.operator}>
              {entry.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {inlineValue()}

      {/* Remove */}
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        className="shrink-0 text-text-3"
        disabled={disabled}
        aria-label={t("templates.conditions.removeCondition")}
        onClick={onRemove}
      >
        <Trash2Icon className="size-4" aria-hidden="true" />
      </Button>

      {idListInput}
    </div>
  );
};
