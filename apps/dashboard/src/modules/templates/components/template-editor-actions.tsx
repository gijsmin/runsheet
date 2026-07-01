import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  ArchiveIcon,
  EyeIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
  SendIcon,
  SunIcon,
} from "lucide-react";

export type TemplateEditorActionTemplate =
  | {
      id: string;
      status: "ACTIVE" | "ARCHIVED";
    }
  | null;

type TemplateEditorActionsProps = {
  canPreview: boolean;
  canManage: boolean;
  canSend: boolean;
  hasManageMenu: boolean;
  template: TemplateEditorActionTemplate;
  panelOpen: boolean;
  onPanelOpenChange: (open: boolean) => void;
  onPreview: () => void;
  onSend: () => void;
  onArchive: (templateId: string) => void;
  onRestore: (templateId: string) => void;
};

/** Desktop editor action cluster: preview, style panel, send/archive overflow. */
export const TemplateEditorDesktopActions = ({
  canPreview,
  canManage,
  canSend,
  hasManageMenu,
  template,
  panelOpen,
  onPanelOpenChange,
  onPreview,
  onSend,
  onArchive,
  onRestore,
}: TemplateEditorActionsProps) => {
  const t = useTranslation();
  return (
    <>
      {canPreview ? (
        <Button type="button" size="sm" variant="ghost" onClick={onPreview}>
          <EyeIcon className="size-4" data-icon="inline-start" />
          {t("templates.actions.previewAs")}
        </Button>
      ) : null}
      <Button
        type="button"
        size="sm"
        variant={panelOpen ? "outline" : "ghost"}
        aria-pressed={panelOpen}
        className={
          panelOpen
            ? "border-primary text-primary hover:text-primary"
            : undefined
        }
        onClick={() => onPanelOpenChange(!panelOpen)}
      >
        <SunIcon className="size-4" data-icon="inline-start" />
        {t("templates.properties.title")}
      </Button>
      {hasManageMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={t("templates.actions.more")}
              />
            }
          >
            <MoreHorizontalIcon className="size-4" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            {canSend && canManage ? (
              <DropdownMenuItem onClick={onSend}>
                <SendIcon aria-hidden="true" />
                {t("templates.send.title")}
              </DropdownMenuItem>
            ) : null}
            {template && canManage ? (
              template.status === "ARCHIVED" ? (
                <DropdownMenuItem onClick={() => onRestore(template.id)}>
                  <RotateCcwIcon aria-hidden="true" />
                  {t("templates.actions.restore")}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onArchive(template.id)}
                >
                  <ArchiveIcon aria-hidden="true" />
                  {t("templates.actions.archive")}
                </DropdownMenuItem>
              )
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </>
  );
};
