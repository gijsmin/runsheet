import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import { Switch } from "@runsheet/ui/components/ui/switch";
import type { SectionNode } from "@runsheet/validation";

/**
 * The editable fields for a section — title + show-title toggle. Shared between
 * the desktop section panel and the mobile "Edit section" sheet so the edit
 * logic lives in one place.
 */
export const SectionTitleFields = ({
  node,
  readOnly,
  onChange,
}: {
  node: SectionNode;
  readOnly: boolean;
  onChange: (node: SectionNode) => void;
}) => {
  const t = useTranslation();
  const setAttrs = (attrs: Partial<SectionNode["attrs"]>) =>
    onChange({ ...node, attrs: { ...node.attrs, ...attrs } });
  return (
    <>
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
    </>
  );
};
