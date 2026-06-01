import { useTranslation } from "@runsheet/i18n";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { ChevronLeftIcon } from "lucide-react";

export const RoleCreatePaneHeader = ({
  mode,
  onRequestClose,
}: {
  mode: "create" | "duplicate";
  onRequestClose: () => void;
}) => {
  const t = useTranslation();
  const isDuplicate = mode === "duplicate";
  return (
    <>
      <button
        type="button"
        onClick={onRequestClose}
        className="flex h-11 shrink-0 items-center gap-1 border-border-1 border-b px-3 font-medium text-sm text-text-2 transition-colors hover:text-foreground lg:hidden"
      >
        <ChevronLeftIcon className="-ml-1 size-4" aria-hidden="true" />
        {t("roles.drawer.back")}
      </button>
      <div className="shrink-0 border-border-1 border-b px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-semibold text-base">
              {isDuplicate
                ? t("roles.duplicate.title")
                : t("roles.create.title")}
            </h2>
            <p className="text-xs text-text-3">
              {isDuplicate
                ? t("roles.duplicate.description")
                : t("roles.create.description")}
            </p>
          </div>
          <WorkspaceCloseButton
            onClick={onRequestClose}
            label={t("roles.drawer.close")}
            className="hidden lg:inline-flex"
          />
        </div>
      </div>
    </>
  );
};
