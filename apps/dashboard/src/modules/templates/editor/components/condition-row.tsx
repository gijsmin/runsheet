import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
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

/** A small leading marker: indigo for the field, orange for the value, amber
 *  when the row still needs attention. Global tokens (the dialog portals outside
 *  the canvas `--tpl-*` scope). */
const Dot = ({ tone }: { tone: "field" | "value" | "warning" }) => (
  <span
    aria-hidden="true"
    className={cn(
      "size-1.5 shrink-0 rounded-full",
      tone === "warning"
        ? "bg-status-yellow-fg"
        : tone === "value"
          ? "bg-status-orange"
          : "bg-primary",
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

  const inlineValue = () => {
    if (!operator || operator.valueKind === "none") return null;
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

    // Assigned-item lists (has any of / has all of) → a multi-select dropdown.
    if (valueKind === "idList") {
      const ids = row.value?.kind === "idList" ? row.value.ids : [];
      if (field && field.valueOptions.length === 0)
        return (
          <p className="min-w-0 flex-1 text-text-3 text-xs">
            {t("templates.conditions.noOptions")}
          </p>
        );
      return (
        <Select
          multiple
          value={ids}
          disabled={disabled}
          onValueChange={(value) =>
            setValue({ kind: "idList", ids: Array.isArray(value) ? value : [] })
          }
        >
          <SelectTrigger
            size="sm"
            className={cn(
              "min-w-0 flex-1",
              ids.length === 0 && "border-status-yellow/50",
            )}
            aria-label={t("templates.conditions.valueAria")}
          >
            <SelectValue>
              {(value) => {
                const selected = Array.isArray(value) ? value : [];
                if (selected.length === 0)
                  return (
                    <span className="text-status-yellow-fg">
                      {t("templates.conditions.selectValue")}
                    </span>
                  );
                const labels = selected.map(
                  (id) =>
                    field?.valueOptions.find((option) => option.value === id)
                      ?.label ?? id,
                );
                return (
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Dot tone="value" />
                    <span className="truncate">{labels.join(", ")}</span>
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
                  <Dot tone="value" />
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
        "flex flex-wrap items-center gap-2 rounded-md border px-2 py-1",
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
                <Dot tone={incomplete ? "warning" : "field"} />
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
    </div>
  );
};
