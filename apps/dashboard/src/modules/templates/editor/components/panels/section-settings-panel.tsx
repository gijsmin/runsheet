import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import { Switch } from "@runsheet/ui/components/ui/switch";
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
import {
  audienceNames,
  joinNames,
  readAudience,
} from "../../lib/section-visibility";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";
import { VisibilityAudiencePicker } from "./visibility-audience-picker";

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
 * edits flow back through `onChange` (section node) / `onMove`.
 */
export const SectionSettingsPanel = ({
  node,
  capabilities,
  supportsVisibility,
  guestlistOptions,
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
  readOnly: boolean;
  onChange: (node: SectionNode) => void;
  onMove: (direction: "up" | "down") => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onEditCustom: () => void;
}) => {
  const t = useTranslation();
  const setAttrs = (attrs: Partial<SectionNode["attrs"]>) =>
    onChange({ ...node, attrs: { ...node.attrs, ...attrs } });
  const setVisibility = (visibility: ConditionalAttrs | undefined) =>
    onChange({ ...node, attrs: { ...node.attrs, visibility } });

  const audience = readAudience(node.attrs.visibility);
  const sentence =
    audience.kind === "everyone"
      ? t("templates.editor.visibility.everyoneHint")
      : audience.kind === "custom"
        ? t("templates.editor.visibility.customHint")
        : t("templates.editor.visibility.shownOnlyTo", {
            audience: joinNames(audienceNames(audience.ids, guestlistOptions)),
          });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-2 border-border-1 border-b px-4 py-3">
        <div className="min-w-0">
          <span className="font-semibold text-sm text-text-1">
            {t("templates.editor.section.title")}
          </span>
          <p className="text-text-3 text-xs">
            {t("templates.editor.section.ownedBy")}
          </p>
        </div>
        {!readOnly && (capabilities.duplicateable || capabilities.removable) ? (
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
      <div className="min-h-0 flex-1 divide-y divide-border-1 overflow-y-auto">
        <Group label={t("templates.editor.section.title")}>
          <div className="space-y-1.5">
            <Label htmlFor="section-title">
              {t("templates.editor.section.sectionTitle")}
            </Label>
            <Input
              id="section-title"
              value={node.attrs.title ?? ""}
              disabled={readOnly}
              placeholder={t("templates.editor.section.titlePlaceholder")}
              onChange={(event) =>
                setAttrs({ title: event.target.value || undefined })
              }
            />
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <Label htmlFor="section-show-title">
              {t("templates.editor.section.showTitle")}
            </Label>
            <Switch
              id="section-show-title"
              checked={node.attrs.showTitle}
              disabled={readOnly}
              onCheckedChange={(checked) => setAttrs({ showTitle: checked })}
            />
          </div>
        </Group>

        {supportsVisibility ? (
          <Group label={t("templates.editor.visibility.heading")}>
            <Label>{t("templates.editor.visibility.who")}</Label>
            <VisibilityAudiencePicker
              value={node.attrs.visibility}
              guestlistOptions={guestlistOptions}
              readOnly={readOnly}
              onChange={setVisibility}
              onEditCustom={onEditCustom}
            />
            <p className="text-text-3 text-xs">{sentence}</p>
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
