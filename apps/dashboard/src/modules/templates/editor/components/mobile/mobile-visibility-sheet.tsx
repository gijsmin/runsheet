import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import type { ConditionalAttrs } from "@runsheet/validation";
import { EyeIcon, SlidersHorizontalIcon } from "lucide-react";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";
import { VisibilityBody } from "../panels/visibility-body";
import { EditorBottomSheet } from "./editor-bottom-sheet";

/**
 * Mobile visibility sheet: "Who should see this section?" — the shared audience
 * picker + sentence, with a separate "Edit custom visibility" entry (which opens
 * the existing dialog). No inline rule-builder here.
 */
export const MobileVisibilitySheet = ({
  open,
  onOpenChange,
  sectionTitle,
  value,
  guestlistOptions,
  readOnly,
  onChange,
  onEditCustom,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sectionTitle: string;
  value: ConditionalAttrs | undefined;
  guestlistOptions: ConditionValueOption[];
  readOnly: boolean;
  onChange: (visibility: ConditionalAttrs | undefined) => void;
  onEditCustom: () => void;
}) => {
  const t = useTranslation();
  return (
    <EditorBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("templates.editor.visibility.who")}
      subtitle={sectionTitle}
      icon={<EyeIcon className="size-4" aria-hidden="true" />}
    >
      <div className="space-y-3 px-4 py-4">
        <VisibilityBody
          value={value}
          guestlistOptions={guestlistOptions}
          readOnly={readOnly}
          onChange={onChange}
          onEditCustom={onEditCustom}
          label={t("templates.editor.mobile.shownTo")}
        />
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={readOnly}
          onClick={onEditCustom}
        >
          <SlidersHorizontalIcon className="size-4" data-icon="inline-start" />
          {t("templates.editor.visibility.editCustom")}
        </Button>
      </div>
    </EditorBottomSheet>
  );
};
