import { useTranslation } from "@runsheet/i18n";
import type { BlockNode, ButtonNode } from "@runsheet/validation";
import { ActionButtonSettingsBody } from "./action-button-settings-body";

/**
 * Right panel for the selected required action button (attendee email
 * confirmation button): a BUTTON eyebrow + title + "required action" subtitle,
 * then the editable presentation (label, alignment, width, variant, accent).
 * The action/destination is server-managed (locked) and the button can't be
 * removed. The settings body is shared with the mobile button-settings sheet.
 */
export const ActionButtonPanel = ({
  node,
  label,
  accentDefault,
  readOnly,
  onChange,
}: {
  node: ButtonNode;
  label: string;
  accentDefault: string;
  readOnly: boolean;
  onChange: (node: BlockNode) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-border-1 border-b px-4 py-3">
        <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
          {t("templates.editor.button.eyebrow")}
        </p>
        <span className="block font-semibold text-sm text-text-1">{label}</span>
        <p className="mt-0.5 text-text-3 text-xs">
          {t("templates.editor.button.subtitle")}
        </p>
      </div>
      <div className="min-h-0 flex-1 divide-y divide-border-1 overflow-y-auto">
        <ActionButtonSettingsBody
          node={node}
          accentDefault={accentDefault}
          readOnly={readOnly}
          onChange={onChange}
        />
      </div>
    </div>
  );
};
