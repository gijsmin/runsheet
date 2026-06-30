import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import type { ConditionalAttrs } from "@runsheet/validation";
import { EyeIcon, Sparkles } from "lucide-react";
import {
  audienceNames,
  joinNames,
  readAudience,
} from "../../lib/section-visibility";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";
import { AudienceList } from "../panels/audience-list";
import { EditorBottomSheet } from "./editor-bottom-sheet";

/**
 * Mobile visibility sheet: "Who should see this section?" — the audience options
 * shown inline (no nested dropdown), the resolved sentence, and a dedicated
 * "Edit custom visibility" entry (which opens the existing dialog). No inline
 * rule-builder here.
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
  const audience = readAudience(value);
  const sentence =
    audience.kind === "everyone"
      ? t("templates.editor.visibility.everyoneHint")
      : audience.kind === "custom"
        ? t("templates.editor.visibility.customHint")
        : t("templates.editor.visibility.shownOnlyTo", {
            audience: joinNames(audienceNames(audience.ids, guestlistOptions)),
          });

  return (
    <EditorBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("templates.editor.visibility.who")}
      subtitle={sectionTitle}
      icon={<EyeIcon className="size-4" aria-hidden="true" />}
    >
      <div className="px-2 pt-1">
        <AudienceList
          value={value}
          guestlistOptions={guestlistOptions}
          onChange={onChange}
          onEditCustom={onEditCustom}
          showCustomLink={false}
        />
      </div>
      <div className="space-y-3 border-border-1 border-t px-4 py-4">
        <p className="flex items-center gap-1.5 text-text-3 text-xs">
          <EyeIcon className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{sentence}</span>
        </p>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={readOnly}
          onClick={onEditCustom}
        >
          <Sparkles className="size-4" data-icon="inline-start" />
          {t("templates.editor.visibility.editCustom")}
        </Button>
      </div>
    </EditorBottomSheet>
  );
};
