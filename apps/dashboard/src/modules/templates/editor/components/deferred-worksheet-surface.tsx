import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import type { TemplateType } from "@runsheet/validation";
import { ClipboardListIcon, MailIcon } from "lucide-react";

/**
 * The friendly deferred state for partner-worksheet templates (`order_page` /
 * `order_email`). The worksheet block kinds and order rendering land with the
 * Orders domain, so the editor explains what the surface is and that editing /
 * preview arrive later — rather than showing an empty or fake canvas.
 */
export const DeferredWorksheetSurface = ({ type }: { type: TemplateType }) => {
  const t = useTranslation();
  const isEmail = type === "order_email";
  const title = isEmail
    ? t("templates.editor.deferred.orderEmailTitle")
    : t("templates.editor.deferred.orderPageTitle");
  const body = isEmail
    ? t("templates.editor.deferred.orderEmailBody")
    : t("templates.editor.deferred.orderPageBody");
  const note = isEmail
    ? t("templates.editor.deferred.orderEmailNote")
    : t("templates.editor.deferred.orderPageNote");
  const Icon = isEmail ? MailIcon : ClipboardListIcon;

  return (
    <div className="flex min-h-0 flex-1 items-center justify-center bg-muted/30 p-6">
      <div className="max-w-md rounded-xl border border-border-1 bg-surface p-8 text-center">
        <span
          className="mx-auto grid size-12 place-items-center rounded-lg bg-brand-soft text-brand-soft-fg"
          aria-hidden="true"
        >
          <Icon className="size-6" />
        </span>
        <Badge variant="outline" className="mt-4 text-text-3">
          {t("templates.editor.deferred.badge")}
        </Badge>
        <h2 className="mt-3 font-semibold text-lg text-text-1">{title}</h2>
        <p className="mt-2 text-sm text-text-2">{body}</p>
        <p className="mt-4 text-text-3 text-xs">{note}</p>
        <p className="mt-1 text-text-3 text-xs">
          {t("templates.editor.deferred.previewNote")}
        </p>
      </div>
    </div>
  );
};
