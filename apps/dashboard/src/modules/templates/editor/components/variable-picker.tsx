import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import { type HTMLAttributes, useMemo, useState } from "react";
import { matchesTextSearch } from "@/lib/text-search";
import type {
  VariablePresentation,
  VariableScopeGroup,
} from "../registries/template-variable-catalog";

/**
 * Searchable variable catalog list. Caller-driven: `onSelect` decides what
 * happens with a chosen variable — the toolbar inserts a new node, the inline
 * variable pill swaps its own `scope`/`key`. The catalog passed in is already
 * scoped to the template type's allow-list.
 */
export const VariablePicker = ({
  variableCatalog,
  onSelect,
  onClose,
}: {
  variableCatalog: VariableScopeGroup[];
  onSelect: (entry: VariablePresentation) => void;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const [search, setSearch] = useState("");
  const scrollRegionProps = {
    role: "region",
    tabIndex: 0,
    "aria-label": t("templates.editor.variablePicker.title"),
  } satisfies HTMLAttributes<HTMLDivElement>;

  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return variableCatalog;
    return variableCatalog
      .map((group) => ({
        ...group,
        entries: group.entries.filter((entry) =>
          matchesTextSearch([entry.label], query),
        ),
      }))
      .filter((group) => group.entries.length > 0);
  }, [search, variableCatalog]);

  const choose = (entry: VariablePresentation) => {
    onSelect(entry);
    onClose();
  };

  return (
    <div className="flex max-h-[26rem] flex-col">
      <div className="border-border-1 border-b p-2">
        <Input
          size="sm"
          value={search}
          placeholder={t("templates.editor.variablePicker.searchPlaceholder")}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div
        className="no-scrollbar overflow-y-auto overscroll-contain p-1"
        {...scrollRegionProps}
      >
        {groups.length === 0 ? (
          <p className="px-2 py-3 text-text-3 text-sm">
            {t("templates.list.noResultsTitle")}
          </p>
        ) : (
          groups.map((group) => (
            <div key={group.scope} className="mb-1">
              <p className="px-2 py-1 font-medium text-text-3 text-xxs uppercase tracking-wide">
                {group.scopeLabel}
              </p>
              {group.entries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => choose(entry)}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm text-text-1 hover:bg-overlay-item-hover"
                >
                  <span className="truncate">{entry.label}</span>
                  {entry.availability === "forward_seam" ? (
                    <span
                      className={cn(
                        "shrink-0 rounded bg-surface-2 px-1.5 py-0.5 font-medium text-text-3 text-xxs",
                      )}
                    >
                      {t("templates.editor.variablePicker.forwardSeam")}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          ))
        )}
      </div>
      <p className="border-border-1 border-t px-3 py-2 text-text-3 text-xs">
        {t("templates.editor.variablePicker.note")}
      </p>
    </div>
  );
};
