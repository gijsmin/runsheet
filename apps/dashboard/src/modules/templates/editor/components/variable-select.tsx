import { useTranslation } from "@runsheet/i18n";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import type { Editor } from "@tiptap/react";
import { useMemo } from "react";
import type { SelectedBlock } from "../core/editor-state";
import { liveBlockAttrs } from "../lib/editor-actions";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";

const str = (value: unknown): string =>
  typeof value === "string" ? value : "";

/**
 * Dropdown that swaps the selected inline variable for another from the catalog.
 * Grouped by scope; the value is the catalog entry id so keys containing dots
 * stay intact. Writes `scope`/`key` back to the variable node.
 */
export const VariableSelect = ({
  editor,
  selected,
  variableCatalog,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  variableCatalog: VariableScopeGroup[];
  disabled: boolean;
}) => {
  const t = useTranslation();
  const attrs = liveBlockAttrs(editor, selected.pos, selected.attrs);
  const scope = str(attrs.scope);
  const key = str(attrs.key);
  const entries = useMemo(
    () => variableCatalog.flatMap((group) => group.entries),
    [variableCatalog],
  );
  const current = entries.find(
    (entry) => entry.scope === scope && entry.key === key,
  );

  const change = (id: string | null) => {
    const entry = entries.find((candidate) => candidate.id === id);
    if (!entry) return;
    editor
      .chain()
      .focus()
      .updateAttributes("variable", { scope: entry.scope, key: entry.key })
      .run();
  };

  return (
    <Select
      value={current?.id ?? ""}
      disabled={disabled}
      onValueChange={change}
    >
      <SelectTrigger
        size="sm"
        className="min-w-44"
        aria-label={t("templates.actions.variable")}
      >
        <SelectValue>{current?.label ?? `${scope}.${key}`}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {variableCatalog.map((group) => (
          <SelectGroup key={group.scope}>
            <SelectLabel>{group.scopeLabel}</SelectLabel>
            {group.entries.map((entry) => (
              <SelectItem key={entry.id} value={entry.id}>
                {entry.label}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
};
