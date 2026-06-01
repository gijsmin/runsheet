import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { extractAppError, isAppError } from "@/lib/app-error";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useLeaveWorkspace } from "@/modules/workspaces/members/api/use-leave-workspace";
import { mapLeaveWorkspaceError } from "@/modules/workspaces/members/lib/member-error-map";

type LeaveWorkspaceDialogProps = {
  workspace: Pick<ActiveWorkspace, "id" | "name" | "slug" | "logo">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Shared destructive confirmation for leaving the active workspace. */
export const LeaveWorkspaceDialog = ({
  workspace,
  open,
  onOpenChange,
}: LeaveWorkspaceDialogProps) => {
  const t = useTranslation();
  const router = useRouter();
  const { leaveWorkspace, fetching } = useLeaveWorkspace();
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = () => {
    void leaveWorkspace(workspace.id)
      .then(({ navigationTarget }) => {
        toast.success(t("members.detail.leaveWorkspace.success"));
        setError(null);
        onOpenChange(false);
        router.history.replace(navigationTarget);
      })
      .catch((caught) => {
        const appError = isAppError(caught) ? caught : extractAppError(caught);
        const message = t(mapLeaveWorkspaceError(appError));
        setError(message);
        toast.error(message);
      });
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) setError(null);
      }}
      title={t("members.detail.leaveWorkspace.confirm.title", {
        workspaceName: workspace.name,
      })}
      description={t("members.detail.leaveWorkspace.confirm.body")}
      tone="destructive"
      cancelLabel={t("common.cancel")}
      confirmLabel={t("members.detail.leaveWorkspace.confirm.confirm")}
      confirming={fetching}
      onConfirm={handleConfirm}
    >
      <div className="flex items-center gap-2.5 rounded-[7px] border border-border-1 bg-surface-2 px-[11px] py-[9px]">
        <Avatar
          role="img"
          aria-label={workspace.name}
          size="sm"
          className="size-7 text-or"
        >
          <AvatarImage src={workspace.logo?.url ?? undefined} alt="" />
          <AvatarFallback style={seedToColors(workspace.id)}>
            {getAvatarInitials(workspace.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium leading-[1.2] text-foreground">
            {workspace.name}
          </p>
          <p className="truncate text-or leading-4 text-text-3">
            {workspace.slug}
          </p>
        </div>
      </div>
      {error ? (
        <p className="text-xs leading-5 text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </ConfirmDialog>
  );
};
