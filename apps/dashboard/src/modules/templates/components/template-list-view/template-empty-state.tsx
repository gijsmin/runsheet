import { useTranslation } from "@runsheet/i18n";
import { LayoutTemplateIcon, PlusIcon } from "lucide-react";
import { TEMPLATE_TYPE_ORDER } from "../../lib/template-type-ui";
import type { TemplateType } from "../types";
import { TemplateCreateOptionContent } from "./template-create-options";

/**
 * True-empty state (zero templates). Suppresses the toolbar/table entirely and
 * offers the four creation cards (2×2 on desktop, stacked on mobile).
 */
export const TemplateEmptyState = ({
  canCreate,
  onCreate,
}: {
  canCreate: boolean;
  onCreate: (type: TemplateType) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-brand-soft text-primary">
          <LayoutTemplateIcon className="size-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-semibold text-lg text-text-1">
          {t("templates.list.emptyTitle")}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-text-3">
          {t("templates.list.emptyDescription")}
        </p>

        {canCreate ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {TEMPLATE_TYPE_ORDER.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => onCreate(type)}
                className="flex items-center gap-3 rounded-xl border border-border-1 bg-surface p-4 text-left transition-colors hover:border-border-2 hover:bg-hover"
              >
                <TemplateCreateOptionContent type={type} />
                <PlusIcon
                  className="ml-auto size-4 shrink-0 text-text-3"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        ) : null}

        <p className="mt-6 text-text-3 text-xs">
          {t("templates.list.emptyNote")}
        </p>
      </div>
    </div>
  );
};
