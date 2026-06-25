import { useTranslation } from "@runsheet/i18n";
import { TEMPLATE_TYPE_UI } from "../../lib/template-type-ui";
import type { TemplateType } from "../types";
import { TemplateTypeTile } from "./template-type-tile";

/**
 * Shared inner content for a "create a template" option — icon tile + label +
 * description. Each surface (desktop dropdown, mobile sheet, empty-state cards)
 * provides its own wrapper (menu item / button / card) and trailing affordance.
 */
export const TemplateCreateOptionContent = ({
  type,
  tileSize = "md",
}: {
  type: TemplateType;
  tileSize?: "sm" | "md" | "lg";
}) => {
  const t = useTranslation();
  const ui = TEMPLATE_TYPE_UI[type];
  return (
    <>
      <TemplateTypeTile type={type} size={tileSize} />
      <span className="flex min-w-0 flex-col">
        <span className="font-medium text-sm text-text-1">
          {t(ui.labelKey)}
        </span>
        <span className="text-text-3 text-xs">
          {t(ui.createDescriptionKey)}
        </span>
      </span>
    </>
  );
};
