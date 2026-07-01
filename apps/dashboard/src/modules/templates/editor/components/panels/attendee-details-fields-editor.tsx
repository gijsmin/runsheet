import { arrayMove } from "@dnd-kit/sortable";
import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { Switch } from "@runsheet/ui/components/ui/switch";
import type { AttendeeDetailsField } from "@runsheet/validation";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import {
  buildVariableScopeGroups,
  resolveVariableLabel,
  type VariablePresentation,
} from "../../registries/template-variable-catalog";
import { VariablePicker } from "../variable-picker";

// The attendee-details block only exists on briefing pages.
const TEMPLATE_TYPE = "briefing_page" as const;

// Only the variables that resolve today in the briefing render context (plus the
// custom-field entry). Everything else the catalog offers (event.*, arrivalDate,
// phone, …) is intentionally hidden here — configured rows must resolve.
const FIELD_ALLOWLIST: ReadonlySet<string> = new Set([
  "attendee.fullName",
  "attendee.firstName",
  "attendee.lastName",
  "attendee.email",
  "guestlist.name",
  "assignedItems.count",
  "attendee.customField.*",
]);

/**
 * The configurable "Fields" editor for the attendee-details block. Each row edits
 * a field's label, visibility and (for a specific custom field) its portable key,
 * with up/down reorder and remove. New rows come from the shared variable picker,
 * narrowed to the allow-list above; picking the custom-field entry appends a row
 * whose key the author fills in. Persists the full `fields` array on every edit.
 */
export const AttendeeDetailsFieldsEditor = ({
  fields,
  readOnly,
  onChange,
}: {
  fields: AttendeeDetailsField[];
  readOnly: boolean;
  onChange: (fields: AttendeeDetailsField[]) => void;
}) => {
  const t = useTranslation();
  const [pickerOpen, setPickerOpen] = useState(false);

  const catalog = useMemo(
    () =>
      buildVariableScopeGroups(TEMPLATE_TYPE, t)
        .map((group) => ({
          ...group,
          entries: group.entries.filter((entry) =>
            FIELD_ALLOWLIST.has(`${entry.scope}.${entry.key}`),
          ),
        }))
        .filter((group) => group.entries.length > 0),
    [t],
  );

  const patch = (id: string, next: Partial<AttendeeDetailsField>) =>
    onChange(
      fields.map((field) => (field.id === id ? { ...field, ...next } : field)),
    );

  const remove = (id: string) =>
    onChange(fields.filter((field) => field.id !== id));

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    onChange(arrayMove(fields, index, target));
  };

  const add = (entry: VariablePresentation) => {
    const id = crypto.randomUUID();
    const field: AttendeeDetailsField =
      entry.scope === "attendee.customField"
        ? {
            id,
            label: entry.label,
            source: { type: "customField", key: "" },
            visible: true,
          }
        : {
            id,
            label: entry.label,
            source: { type: "variable", scope: entry.scope, key: entry.key },
            visible: true,
          };
    onChange([...fields, field]);
    setPickerOpen(false);
  };

  return (
    <section className="space-y-2.5 px-4 py-3">
      <div className="space-y-0.5">
        <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
          {t("templates.editor.managed.fields.title")}
        </p>
        <p className="text-text-3 text-xs">
          {t("templates.editor.managed.fields.description")}
        </p>
      </div>

      {fields.length === 0 ? (
        <p className="rounded-md bg-muted px-3 py-2 text-text-3 text-xs">
          {t("templates.editor.managed.fields.empty")}
        </p>
      ) : (
        <ul className="space-y-2">
          {fields.map((field, index) => {
            const keyMissing =
              field.source.type === "customField" &&
              field.source.key.trim() === "";
            return (
              <li
                key={field.id}
                className="space-y-1.5 rounded-md border border-border-1 p-2"
              >
                <div className="flex items-center gap-1.5">
                  <Input
                    size="sm"
                    aria-label={t(
                      "templates.editor.managed.fields.labelPlaceholder",
                    )}
                    placeholder={t(
                      "templates.editor.managed.fields.labelPlaceholder",
                    )}
                    value={field.label}
                    disabled={readOnly}
                    onChange={(event) =>
                      patch(field.id, { label: event.target.value })
                    }
                  />
                  <Switch
                    size="sm"
                    aria-label={t("templates.editor.managed.fields.show")}
                    checked={field.visible}
                    disabled={readOnly}
                    onCheckedChange={(visible) => patch(field.id, { visible })}
                  />
                </div>

                {field.source.type === "variable" ? (
                  <span className="inline-flex rounded bg-surface-2 px-1.5 py-0.5 text-text-3 text-xxs">
                    {resolveVariableLabel(
                      catalog,
                      field.source.scope,
                      field.source.key,
                    ) ?? `${field.source.scope}.${field.source.key}`}
                  </span>
                ) : null}

                {field.source.type === "customFields" ? (
                  <span className="inline-flex rounded bg-surface-2 px-1.5 py-0.5 text-text-3 text-xxs">
                    {t("templates.editor.managed.fields.allCustomFields")}
                  </span>
                ) : null}

                {field.source.type === "customField" ? (
                  <div className="space-y-1">
                    <Input
                      size="sm"
                      aria-label={t(
                        "templates.editor.managed.fields.customFieldKey",
                      )}
                      placeholder={t(
                        "templates.editor.managed.fields.customFieldKey",
                      )}
                      value={field.source.key}
                      disabled={readOnly}
                      onChange={(event) =>
                        patch(field.id, {
                          source: {
                            type: "customField",
                            key: event.target.value,
                          },
                        })
                      }
                    />
                    {keyMissing ? (
                      <p className="text-destructive text-xxs">
                        {t(
                          "templates.editor.managed.fields.customFieldKeyRequired",
                        )}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {readOnly ? null : (
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t("templates.editor.managed.fields.moveUp")}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUpIcon className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t("templates.editor.managed.fields.moveDown")}
                      disabled={index === fields.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDownIcon className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      className="ml-auto"
                      aria-label={t("templates.editor.managed.fields.remove")}
                      onClick={() => remove(field.id)}
                    >
                      <Trash2Icon className="size-4" />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {readOnly ? null : (
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger
            render={<Button type="button" size="sm" variant="outline" />}
          >
            <PlusIcon className="size-4" />
            {t("templates.editor.managed.fields.add")}
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-72 p-0"
            aria-label={t("templates.editor.variablePicker.title")}
          >
            <VariablePicker
              variableCatalog={catalog}
              onSelect={add}
              onClose={() => setPickerOpen(false)}
            />
          </PopoverContent>
        </Popover>
      )}
    </section>
  );
};
