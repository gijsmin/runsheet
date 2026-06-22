import { useTranslation } from "@runsheet/i18n";
import { ToggleChip } from "@runsheet/ui/components/forms/toggle-chip";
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
import type { Editor } from "@tiptap/react";
import type { SelectedBlock } from "../core/editor-state";

const str = (value: unknown): string =>
  typeof value === "string" ? value : "";
const bool = (value: unknown): boolean => value === true;
const arr = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];

const Row = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1.5">
    <Label className="text-text-2 text-xs">{label}</Label>
    {children}
  </div>
);

export const BlockConfigPanel = ({
  editor,
  selected,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const { kind, attrs } = selected;

  const update = (patch: Record<string, unknown>) =>
    editor.chain().focus().updateAttributes(kind, patch).run();

  const enumSelect = (field: string, options: string[], fallback: string) => (
    <Select
      value={str(attrs[field]) || fallback}
      disabled={disabled}
      onValueChange={(value) => update({ [field]: value })}
    >
      <SelectTrigger size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const switchRow = (field: string, label: string) => (
    <div className="flex items-center justify-between gap-2">
      <Label className="text-text-2 text-xs">{label}</Label>
      <Switch
        checked={bool(attrs[field])}
        disabled={disabled}
        onCheckedChange={(checked) => update({ [field]: checked })}
      />
    </div>
  );

  if (kind === "callout") {
    return (
      <div className="flex flex-col gap-3 p-4">
        <Row label={t("templates.blocks.callout")}>
          {enumSelect("tone", ["info", "success", "warning", "danger"], "info")}
        </Row>
      </div>
    );
  }

  if (kind === "button" || kind === "email_button" || kind === "order_button") {
    return (
      <div className="flex flex-col gap-3 p-4">
        <Row label="Label">
          <Input
            size="sm"
            value={str(attrs.label)}
            disabled={disabled}
            onChange={(event) => update({ label: event.target.value })}
          />
        </Row>
        <Row label="Style">
          {enumSelect("style", ["primary", "secondary", "link"], "primary")}
        </Row>
        <Row label={t("templates.editor.toolbar.link")}>
          <Input
            size="sm"
            value={str(attrs.href)}
            placeholder={t("templates.editor.toolbar.linkPlaceholder")}
            disabled={disabled}
            onChange={(event) => update({ href: event.target.value || null })}
          />
        </Row>
      </div>
    );
  }

  if (kind === "image") {
    return (
      <div className="flex flex-col gap-3 p-4">
        <Row label={t("templates.editor.media.altLabel")}>
          <Input
            size="sm"
            value={str(attrs.alt)}
            disabled={disabled}
            onChange={(event) => update({ alt: event.target.value || null })}
          />
        </Row>
      </div>
    );
  }

  if (kind === "file_download" || kind === "map_link") {
    return (
      <div className="flex flex-col gap-3 p-4">
        {kind === "map_link" ? (
          <Row label={t("templates.editor.toolbar.link")}>
            <Input
              size="sm"
              value={str(attrs.href)}
              disabled={disabled}
              onChange={(event) => update({ href: event.target.value })}
            />
          </Row>
        ) : null}
        <Row label="Label">
          <Input
            size="sm"
            value={str(attrs.label)}
            disabled={disabled}
            onChange={(event) => update({ label: event.target.value || null })}
          />
        </Row>
      </div>
    );
  }

  if (kind === "attendee_table") {
    const columns = arr(attrs.columns);
    const toggleColumn = (column: string) => {
      const next = columns.includes(column)
        ? columns.filter((value) => value !== column)
        : [...columns, column];
      if (next.length > 0) update({ columns: next });
    };
    return (
      <div className="flex flex-col gap-3 p-4">
        <Row label="Data source">
          {enumSelect(
            "dataSource",
            ["guestlist_attendees"],
            "guestlist_attendees",
          )}
        </Row>
        <Row label="Render mode">
          {enumSelect("renderMode", ["row_per_attendee"], "row_per_attendee")}
        </Row>
        <Row label="Sort by">
          {enumSelect(
            "sortBy",
            ["name_asc", "name_desc", "created_asc"],
            "name_asc",
          )}
        </Row>
        <Row label="Columns">
          <div className="flex flex-col gap-1.5">
            {["name", "email", "company", "status"].map((column) => (
              <ToggleChip
                key={column}
                label={column}
                selected={columns.includes(column)}
                disabled={disabled}
                onToggle={() => toggleColumn(column)}
              />
            ))}
          </div>
        </Row>
        <Row label="Empty state">
          {enumSelect("emptyBehavior", ["hide", "show_message"], "hide")}
        </Row>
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
        booleanFields.map(([field]) => switchRow(field, field))
      ) : (
        <p className="text-text-3 text-sm">
          {t("templates.properties.noSelection")}
        </p>
      )}
    </div>
  );
};
