import { useTranslation } from "@runsheet/i18n";
import type { BlockNode } from "@runsheet/validation";
import { LockIcon } from "lucide-react";
import { managedDescriptionKey } from "../cards/managed-placeholder";

/**
 * Right panel for a selected system/managed block (event header, general
 * information, …). Explains that Runsheet fills it in; there is no delete action,
 * and a required block says why it can't be removed.
 */
export const ManagedBlockPanel = ({
  node,
  label,
  removable,
}: {
  node: BlockNode;
  label: string;
  removable: boolean;
}) => {
  const t = useTranslation();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-border-1 border-b px-4 py-3">
        <span className="font-semibold text-sm text-text-1">{label}</span>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        <p className="flex items-center gap-1.5 font-medium text-[11px] text-text-4 uppercase tracking-wide">
          <LockIcon className="size-3" aria-hidden="true" />
          {t("templates.editor.managedByRunsheet")}
        </p>
        <p className="text-sm text-text-2">
          {t(managedDescriptionKey(node.type))}
        </p>
        {removable ? null : (
          <p className="rounded-md bg-muted px-3 py-2 text-text-3 text-xs">
            {t("templates.editor.managed.requiredNote")}
          </p>
        )}
      </div>
    </div>
  );
};
