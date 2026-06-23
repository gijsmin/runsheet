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
/** Shared compact control sizing (overrides the Select/Input default 14px). */
const CONTROL = "h-8 text-xs";

/** Each condition source gets a distinct, subtle dot colour; amber while the
 *  row still needs a value. Global tokens — the dialog portals outside the
 *  canvas `--tpl-*` scope, so `--tpl-*` would resolve transparent here. */
const SOURCE_DOT: Record<string, string> = {
  attendee: "bg-status-green",
  "attendee.customField": "bg-status-blue",
  assignedItems: "bg-status-orange",
  guestlist: "bg-status-purple",
};
const dotColor = (source: string, incomplete: boolean): string =>
  incomplete ? "bg-status-yellow-fg" : (SOURCE_DOT[source] ?? "bg-primary");

const Dot = ({ className }: { className: string }) => (
  <span
    aria-hidden="true"
    className={cn("size-1.5 shrink-0 rounded-full", className)}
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
  const valueDot = dotColor(row.source, false);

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
  const placeholder = (
    <span className="text-status-yellow-fg">
      {t("templates.conditions.selectValue")}
    </span>
  );

  const inlineValue = () => {
    if (!operator || operator.valueKind === "none") return null;
    const { valueKind } = operator;

    if (valueKind === "text") {
      const text = row.value?.kind === "text" ? row.value.text : "";
      return (
        <Input
          className={cn(
            "min-w-0 flex-1",
            CONTROL,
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

    // Assigned-item lists (has any of / has all of) → a multi-select dropdown.
    if (valueKind === "idList") {
      const ids = row.value?.kind === "idList" ? row.value.ids : [];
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
              CONTROL,
              ids.length === 0 && "border-status-yellow/50",
            )}
            aria-label={t("templates.conditions.valueAria")}
          >
            <SelectValue>
              {(value) => {
                const selected = Array.isArray(value) ? value : [];
                if (selected.length === 0) return placeholder;
                const labels = selected.map(
                  (id) =>
                    field?.valueOptions.find((option) => option.value === id)
                      ?.label ?? id,
                );
                return (
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Dot className={valueDot} />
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
            CONTROL,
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
                  <Dot className={valueDot} />
                  <span className="truncate">{label}</span>
                </span>
              ) : (
                placeholder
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
        "flex flex-wrap items-center gap-2 rounded-md border p-1.5",
        incomplete
          ? "border-status-yellow/50 bg-status-yellow-soft"
          : "border-border-1 bg-surface-3",
      )}
    >
      {/* Field — fixed compact column so values get the remaining width. */}
      <Select value={fieldKey} disabled={disabled} onValueChange={selectField}>
        <SelectTrigger
          size="sm"
          className={cn("min-w-0 flex-[1.4]", CONTROL)}
          aria-label={t("templates.conditions.fieldAria")}
        >
          <SelectValue>
            {() => (
              <span className="flex min-w-0 items-center gap-1.5">
                <Dot className={dotColor(row.source, incomplete)} />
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
          className={cn("w-[130px] shrink-0", CONTROL)}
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
        className="size-8 shrink-0 text-text-3"
        disabled={disabled}
        aria-label={t("templates.conditions.removeCondition")}
        onClick={onRemove}
      >
        <Trash2Icon className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
};
