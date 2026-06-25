import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { ChevronDownIcon, PlusIcon } from "lucide-react";
import { TEMPLATE_TYPE_ORDER } from "../../lib/template-type-ui";
import type { TemplateType } from "../types";
import { TemplateCreateOptionContent } from "./template-create-options";

/**
 * Desktop "New template" dropdown: a heading plus one row per type. Each row
 * starts creation with that type preselected.
 */
export const TemplateCreateMenu = ({
  onCreate,
}: {
  onCreate: (type: TemplateType) => void;
}) => {
  const t = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button type="button" size="sm" />}>
        <PlusIcon aria-hidden="true" />
        {t("templates.actions.newTemplate")}
        <ChevronDownIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 p-1">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="uppercase tracking-wide text-text-3">
            {t("templates.create.heading")}
          </DropdownMenuLabel>
          {TEMPLATE_TYPE_ORDER.map((type) => (
            <DropdownMenuItem
              key={type}
              className="items-start gap-3 py-2"
              onClick={() => onCreate(type)}
            >
              <TemplateCreateOptionContent type={type} tileSize="sm" />
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
