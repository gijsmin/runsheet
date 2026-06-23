import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { motion } from "@runsheet/ui/motion/react";
import type {
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import { XIcon } from "lucide-react";
import { TemplateStylesForm } from "./template-styles-form";

/**
 * Right properties panel — Template styles only. Block configuration lives in
 * the contextual popover (desktop) / docked bar + Sheet (mobile), so this panel
 * is stable while editing blocks and never switches on selection.
 */
export const PropertiesPanel = ({
  style,
  onStyleChange,
  typeValue,
  onTypeChange,
  typeLocked,
  onClose,
  disabled,
}: {
  style: TemplateStyleConfiguration;
  onStyleChange: (next: TemplateStyleConfiguration) => void;
  typeValue: TemplateType;
  onTypeChange: (next: TemplateType) => void;
  typeLocked: boolean;
  onClose?: (() => void) | undefined;
  disabled: boolean;
}) => {
  const t = useTranslation();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between border-border-1 border-b px-4 py-3">
        <span className="font-semibold text-sm text-text-1">
          {t("templates.properties.title")}
        </span>
        {onClose ? (
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label={t("templates.actions.cancel")}
            onClick={onClose}
          >
            <XIcon className="size-4" />
          </Button>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14, ease: "easeOut" }}
        >
          <TemplateStylesForm
            value={style}
            onChange={onStyleChange}
            typeValue={typeValue}
            onTypeChange={onTypeChange}
            typeLocked={typeLocked}
            disabled={disabled}
          />
        </motion.div>
      </div>
    </div>
  );
};
