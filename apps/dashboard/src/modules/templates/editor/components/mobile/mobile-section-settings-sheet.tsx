import { useTranslation } from "@runsheet/i18n";
import type { SectionNode } from "@runsheet/validation";
import { TextIcon } from "lucide-react";
import { SectionTitleFields } from "../panels/section-title-fields";
import { EditorBottomSheet } from "./editor-bottom-sheet";

/** Mobile "Edit section" sheet — the shared section title fields. */
export const MobileSectionSettingsSheet = ({
  open,
  onOpenChange,
  node,
  readOnly,
  onChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node: SectionNode;
  readOnly: boolean;
  onChange: (node: SectionNode) => void;
}) => {
  const t = useTranslation();
  return (
    <EditorBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("templates.editor.mobile.editSection")}
      subtitle={t("templates.editor.mobile.editableSection")}
      icon={<TextIcon className="size-4" aria-hidden="true" />}
    >
      <div className="space-y-3 px-4 py-4">
        <SectionTitleFields
          node={node}
          readOnly={readOnly}
          onChange={onChange}
        />
      </div>
    </EditorBottomSheet>
  );
};
