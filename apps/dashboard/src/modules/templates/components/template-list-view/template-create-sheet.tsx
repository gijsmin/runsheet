import { useTranslation } from "@runsheet/i18n";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { TEMPLATE_TYPE_ORDER } from "../../lib/template-type-ui";
import type { TemplateType } from "../types";
import { TemplateCreateOptionContent } from "./template-create-options";

/**
 * Mobile "New template" bottom sheet — the four creation options. Opened by the
 * mobile header's plus button; built-in close button + dimmed backdrop, with
 * safe-area padding at the bottom.
 */
export const TemplateCreateSheet = ({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (type: TemplateType) => void;
}) => {
  const t = useTranslation();
  const select = (type: TemplateType) => {
    onCreate(type);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="gap-0 rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div
          className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-border"
          aria-hidden="true"
        />
        <SheetHeader className="pb-2">
          <SheetTitle>{t("templates.create.title")}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col px-2 pb-2">
          {TEMPLATE_TYPE_ORDER.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => select(type)}
              className="flex items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-hover"
            >
              <TemplateCreateOptionContent type={type} />
            </button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};
