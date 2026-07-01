import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import type {
  BlockCapabilities,
  ConditionalAttrs,
  SectionNode,
} from "@runsheet/validation";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  MoreHorizontalIcon,
  Trash2Icon,
} from "lucide-react";
import type { ReactNode } from "react";
import type {
  ConditionSourceGroup,
  ConditionValueOption,
} from "../../registries/template-condition-catalog";
import { SectionTitleFields } from "./section-title-fields";
import { VisibilityBody } from "./visibility-body";

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <section className="space-y-2 px-4 py-3">
    <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
      {label}
    </p>
    {children}
  </section>
);

/**
 * Right panel for a selected editable section: title + show-title toggle,
 * the simplified visibility picker (page surfaces), and reorder actions. All
 * edits flow back through `onChange` (section node) / `onMove`. The field bodies
 * are shared with the mobile sheets.
 */
export const SectionSettingsPanel = ({
  node,
  capabilities,
  supportsVisibility,
  guestlistOptions,
  conditionCatalog,
  readOnly,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
  onEditCustom,
}: {
  node: SectionNode;
  capabilities: BlockCapabilities;
  supportsVisibility: boolean;
  guestlistOptions: ConditionValueOption[];
  conditionCatalog: ConditionSourceGroup[];
  readOnly: boolean;
  onChange: (node: SectionNode) => void;
  onMove: (direction: "up" | "down") => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onEditCustom: () => void;
}) => {
  const t = useTranslation();
  const setVisibility = (visibility: ConditionalAttrs | undefined) =>
    onChange({ ...node, attrs: { ...node.attrs, visibility } });
  const sectionName =
    node.attrs.title?.trim() || t("templates.editor.untitledSection");

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-col gap-1 border-border-1 border-b px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
              {t("templates.editor.section.title")}
            </p>
            <span className="block truncate font-semibold text-sm text-text-1">
              {sectionName}
            </span>
          </div>
          {!readOnly &&
          (capabilities.duplicateable || capabilities.removable) ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label={t("templates.editor.block.moreActions")}
                  />
                }
              >
                <MoreHorizontalIcon className="size-4" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {capabilities.duplicateable ? (
                  <DropdownMenuItem onClick={onDuplicate}>
                    <CopyIcon aria-hidden="true" />
                    {t("templates.editor.section.duplicate")}
                  </DropdownMenuItem>
                ) : null}
                {capabilities.removable ? (
                  <DropdownMenuItem variant="destructive" onClick={onRemove}>
                    <Trash2Icon aria-hidden="true" />
                    {t("templates.editor.section.delete")}
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
        <p className="text-text-3 text-xs">
          {t("templates.editor.section.ownedBy")}
        </p>
      </div>
      <div className="min-h-0 flex-1 divide-y divide-border-1 overflow-y-auto">
        <section className="space-y-2 px-4 py-3">
          <SectionTitleFields
            node={node}
            readOnly={readOnly}
            onChange={onChange}
          />
        </section>

        {supportsVisibility ? (
          <Group label={t("templates.editor.visibility.heading")}>
            <VisibilityBody
              value={node.attrs.visibility}
              guestlistOptions={guestlistOptions}
              conditionCatalog={conditionCatalog}
              readOnly={readOnly}
              onChange={setVisibility}
              onEditCustom={onEditCustom}
            />
          </Group>
        ) : null}

        <Group label={t("templates.editor.section.arrange")}>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={readOnly || !capabilities.movable}
              onClick={() => onMove("up")}
            >
              <ArrowUpIcon className="size-4" data-icon="inline-start" />
              {t("templates.editor.block.moveUp")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={readOnly || !capabilities.movable}
              onClick={() => onMove("down")}
            >
              <ArrowDownIcon className="size-4" data-icon="inline-start" />
              {t("templates.editor.block.moveDown")}
            </Button>
          </div>
        </Group>
      </div>
    </div>
  );
};
