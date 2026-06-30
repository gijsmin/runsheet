import { useTranslation } from "@runsheet/i18n";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import type { SectionNode } from "@runsheet/validation";

/**
 * The editable fields for a section — title + show-title On/Off toggle. Shared
 * between the desktop section panel and the mobile "Edit section" sheet so the
 * edit logic lives in one place.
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
        <Label>{t("templates.editor.section.showTitle")}</Label>
        <SegmentedControl
          ariaLabel={t("templates.editor.section.showTitle")}
          options={[
            {
              value: "on",
              label: t("templates.editor.section.on"),
              disabled: readOnly,
            },
            {
              value: "off",
              label: t("templates.editor.section.off"),
              disabled: readOnly,
            },
          ]}
          value={node.attrs.showTitle ? "on" : "off"}
          onValueChange={(next) => setAttrs({ showTitle: next === "on" })}
        />
      </div>
    </>
  );
};
