import { useTranslation } from "@runsheet/i18n";
import { Label } from "@runsheet/ui/components/ui/label";
import type { ConditionalAttrs } from "@runsheet/validation";
import {
  audienceNames,
  joinNames,
  readAudience,
} from "../../lib/section-visibility";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";
import { VisibilityAudiencePicker } from "./visibility-audience-picker";

/**
 * The "Who should see this section?" control — the simplified audience picker
 * plus the resolved sentence. Shared between the desktop section panel and the
 * mobile visibility sheet; custom rules are edited via `onEditCustom`.
 */
export const VisibilityBody = ({
  value,
  guestlistOptions,
  readOnly,
  onChange,
  onEditCustom,
  label,
}: {
  value: ConditionalAttrs | undefined;
  guestlistOptions: ConditionValueOption[];
  readOnly: boolean;
  onChange: (visibility: ConditionalAttrs | undefined) => void;
  onEditCustom: () => void;
  /** Field label; defaults to "Who should see this section?" (the desktop panel
   *  wording). The mobile sheet passes "Shown to" since the sheet title already
   *  carries the question. */
  label?: string;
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
    <>
      <Label>{label ?? t("templates.editor.visibility.who")}</Label>
      <VisibilityAudiencePicker
        value={value}
        guestlistOptions={guestlistOptions}
        readOnly={readOnly}
        onChange={onChange}
        onEditCustom={onEditCustom}
      />
      <p className="text-text-3 text-xs">{sentence}</p>
      {!readOnly && audience.kind !== "everyone" ? (
        <button
          type="button"
          onClick={onEditCustom}
          className="text-left font-medium text-primary text-xs hover:underline"
        >
          {t("templates.editor.visibility.editCustom")}
        </button>
      ) : null}
    </>
  );
};
