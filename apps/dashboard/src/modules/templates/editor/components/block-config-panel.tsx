import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { Switch } from "@runsheet/ui/components/ui/switch";
import {
  type ImageAlignment,
  type ImageWidthMode,
  imageAlignmentValues,
  imageWidthModeValues,
  type TemplateType,
} from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import { GripVerticalIcon } from "lucide-react";
import { useId } from "react";
import type { SelectedBlock } from "../core/editor-state";
import { liveBlockAttrs } from "../lib/editor-actions";
import { normalizeLinkHref } from "../lib/safe-url";

const str = (value: unknown): string =>
  typeof value === "string" ? value : "";
const bool = (value: unknown): boolean => value === true;
const arr = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];

const titleCase = (value: string): string =>
  value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

type SelectOption = { value: string; label: string };

// Image width-mode / alignment options take their VALUES from the shared
// validation enums (single source of truth with the persisted schema) and their
// labels from i18n.
const WIDTH_MODE_LABEL: Record<ImageWidthMode, TranslationKey> = {
  normal: "templates.editor.media.widthNormal",
  full: "templates.editor.media.widthFull",
};
const ALIGNMENT_LABEL: Record<ImageAlignment, TranslationKey> = {
  left: "templates.editor.media.alignLeft",
  center: "templates.editor.media.alignCenter",
  right: "templates.editor.media.alignRight",
};

const COLUMN_META = [
  { key: "name", path: "attendee.fullName", labelKey: "columnName" },
  { key: "email", path: "attendee.email", labelKey: "columnEmail" },
  { key: "company", path: "attendee.company", labelKey: "columnCompany" },
  {
    key: "status",
    path: "attendee.accreditationStatus",
    labelKey: "columnStatus",
  },
] as const;

const SectionLabel = ({ children }: { children: string }) => (
  <p className="font-medium text-text-3 text-xxs uppercase tracking-wide">
    {children}
  </p>
);

const Field = ({
  label,
  help,
  children,
}: {
  label?: string;
  help?: string;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1.5">
    {label ? <Label className="text-text-2 text-xs">{label}</Label> : null}
    {children}
    {help ? <p className="text-text-3 text-xxs">{help}</p> : null}
  </div>
);

export const BlockConfigPanel = ({
  editor,
  selected,
  templateType,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  templateType: TemplateType;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const fieldId = useId();
  const { kind } = selected;
  const attrs = liveBlockAttrs(editor, selected.pos, selected.attrs);

  const update = (patch: Record<string, unknown>) =>
    editor.chain().focus().updateAttributes(kind, patch).run();

  const enumSelect = (
    field: string,
    options: SelectOption[],
    fallback: string,
    ariaLabel: string,
  ) => (
    <Select
      value={str(attrs[field]) || fallback}
      disabled={disabled}
      onValueChange={(value) => update({ [field]: value })}
    >
      <SelectTrigger size="sm" aria-label={ariaLabel}>
        <SelectValue>
          {(selected) =>
            options.find((option) => option.value === selected)?.label ??
            selected
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  if (kind === "button" || kind === "email_button" || kind === "order_button") {
    const destination =
      templateType === "order_page" || templateType === "order_email"
        ? t("templates.editor.blockConfig.buttonDestinationOrder")
        : t("templates.editor.blockConfig.buttonDestinationBriefing");
    return (
      <div className="flex flex-col gap-3 p-4">
        <Field label={t("templates.editor.blockConfig.label")}>
          <Input
            size="sm"
            aria-label={t("templates.editor.blockConfig.label")}
            value={str(attrs.label)}
            disabled={disabled}
            onChange={(event) => update({ label: event.target.value })}
          />
        </Field>
        <Field
          label={t("templates.editor.blockConfig.destination")}
          help={t("templates.editor.blockConfig.destinationHelp")}
        >
          <p className="rounded-md border border-border-1 bg-surface-2 px-2.5 py-2 text-text-2 text-xs">
            {destination}
          </p>
        </Field>
      </div>
    );
  }

  if (kind === "image") {
    const fullWidth = str(attrs.widthMode) === "full";
    return (
      <div className="flex flex-col gap-3 p-4">
        <Field label={t("templates.editor.media.widthLabel")}>
          {enumSelect(
            "widthMode",
            imageWidthModeValues.map((value) => ({
              value,
              label: t(WIDTH_MODE_LABEL[value]),
            })),
            "normal",
            t("templates.editor.media.widthLabel"),
          )}
        </Field>
        {fullWidth ? null : (
          <Field label={t("templates.editor.media.alignLabel")}>
            {enumSelect(
              "alignment",
              imageAlignmentValues.map((value) => ({
                value,
                label: t(ALIGNMENT_LABEL[value]),
              })),
              "center",
              t("templates.editor.media.alignLabel"),
            )}
          </Field>
        )}
        <Field label={t("templates.editor.media.altLabel")}>
          <Input
            size="sm"
            aria-label={t("templates.editor.media.altLabel")}
            value={str(attrs.alt)}
            disabled={disabled}
            onChange={(event) => update({ alt: event.target.value || null })}
          />
        </Field>
      </div>
    );
  }

  if (
    kind === "file_download" ||
    kind === "map_link" ||
    kind === "link_block"
  ) {
    const showHref = kind === "map_link" || kind === "link_block";
    return (
      <div className="flex flex-col gap-3 p-4">
        {showHref ? (
          <Field label={t("templates.editor.toolbar.link")}>
            <Input
              size="sm"
              aria-label={t("templates.editor.toolbar.link")}
              placeholder={t("templates.editor.toolbar.linkPlaceholder")}
              value={str(attrs.href)}
              disabled={disabled}
              onChange={(event) => update({ href: event.target.value })}
              onBlur={(event) => {
                const next = normalizeLinkHref(event.target.value);
                if (next) update({ href: next });
              }}
            />
          </Field>
        ) : null}
        <Field label={t("templates.editor.blockConfig.label")}>
          <Input
            size="sm"
            aria-label={t("templates.editor.blockConfig.label")}
            value={str(attrs.label)}
            disabled={disabled}
            onChange={(event) => update({ label: event.target.value || null })}
          />
        </Field>
      </div>
    );
  }

  if (kind === "attendee_table") {
    const columns = arr(attrs.columns);
    const orderColumns = (cols: string[]) =>
      COLUMN_META.map((meta) => meta.key).filter((key) => cols.includes(key));
    const toggleColumn = (key: string) => {
      const next = columns.includes(key)
        ? columns.filter((value) => value !== key)
        : [...columns, key];
      if (next.length > 0) update({ columns: orderColumns(next) });
    };

    return (
      <div className="flex flex-col gap-4 p-4">
        <section className="flex flex-col gap-2">
          <SectionLabel>
            {t("templates.editor.blockConfig.source")}
          </SectionLabel>
          <Field
            label={t("templates.editor.blockConfig.dataSource")}
            help={t("templates.editor.blockConfig.dataSourceHelp")}
          >
            {enumSelect(
              "dataSource",
              [
                {
                  value: "guestlist_attendees",
                  label: t("templates.editor.blockConfig.dataSourceGuestlist"),
                },
              ],
              "guestlist_attendees",
              t("templates.editor.blockConfig.dataSource"),
            )}
          </Field>
        </section>

        <section className="flex flex-col gap-2.5">
          <SectionLabel>
            {t("templates.editor.blockConfig.render")}
          </SectionLabel>
          <Field label={t("templates.editor.blockConfig.renderMode")}>
            {enumSelect(
              "renderMode",
              [
                {
                  value: "row_per_attendee",
                  label: t("templates.editor.blockConfig.renderModeRow"),
                },
              ],
              "row_per_attendee",
              t("templates.editor.blockConfig.renderMode"),
            )}
          </Field>
          <Field label={t("templates.editor.blockConfig.sortBy")}>
            {enumSelect(
              "sortBy",
              [
                {
                  value: "name_asc",
                  label: t("templates.editor.blockConfig.sortNameAsc"),
                },
                {
                  value: "name_desc",
                  label: t("templates.editor.blockConfig.sortNameDesc"),
                },
                {
                  value: "created_asc",
                  label: t("templates.editor.blockConfig.sortCreatedAsc"),
                },
              ],
              "name_asc",
              t("templates.editor.blockConfig.sortBy"),
            )}
          </Field>
        </section>

        <section className="flex flex-col gap-2">
          <SectionLabel>
            {t("templates.editor.blockConfig.columns")}
          </SectionLabel>
          <div className="flex flex-col gap-1.5">
            {COLUMN_META.map((meta) => {
              const checked = columns.includes(meta.key);
              return (
                <label
                  key={meta.key}
                  htmlFor={`${fieldId}-${meta.key}`}
                  className="flex items-center gap-2 rounded-md border border-border-1 px-2.5 py-2"
                >
                  <Checkbox
                    id={`${fieldId}-${meta.key}`}
                    checked={checked}
                    disabled={disabled}
                    onCheckedChange={() => toggleColumn(meta.key)}
                  />
                  <span className="flex-1 text-sm text-text-1">
                    {t(
                      `templates.editor.blockConfig.${meta.labelKey}` as TranslationKey,
                    )}
                  </span>
                  <span className="font-mono text-text-3 text-xxs">
                    {meta.path}
                  </span>
                  <GripVerticalIcon
                    className="size-3.5 shrink-0 text-text-4"
                    aria-hidden="true"
                  />
                </label>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <SectionLabel>
            {t("templates.editor.blockConfig.emptyState")}
          </SectionLabel>
          <Field help={t("templates.editor.blockConfig.emptyHelp")}>
            {enumSelect(
              "emptyBehavior",
              [
                {
                  value: "hide",
                  label: t("templates.editor.blockConfig.emptyHide"),
                },
                {
                  value: "show_message",
                  label: t("templates.editor.blockConfig.emptyShow"),
                },
              ],
              "hide",
              t("templates.editor.blockConfig.emptyState"),
            )}
          </Field>
        </section>

        <AlertMessage tone="warning" size="sm">
          {t("templates.editor.blockConfig.resolvesNote")}
        </AlertMessage>
      </div>
    );
  }

  // Generic fallback: boolean toggles for remaining dynamic block config.
  const booleanFields = Object.entries(attrs).filter(
    ([, value]) => typeof value === "boolean",
  );
  return (
    <div className="flex flex-col gap-3 p-4">
      {booleanFields.length > 0 ? (
        booleanFields.map(([field]) => (
          <div key={field} className="flex items-center justify-between gap-2">
            <Label className="text-text-2 text-xs">{titleCase(field)}</Label>
            <Switch
              checked={bool(attrs[field])}
              disabled={disabled}
              onCheckedChange={(checked) => update({ [field]: checked })}
            />
          </div>
        ))
      ) : (
        <p className="text-text-3 text-sm">
          {t("templates.properties.noSelection")}
        </p>
      )}
    </div>
  );
};
