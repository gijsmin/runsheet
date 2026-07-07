import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@runsheet/ui/components/ui/dialog";
import { Kbd } from "@runsheet/ui/components/ui/kbd";
import { UserPlusIcon } from "lucide-react";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { InviteMemberEventAccessSection } from "@/modules/workspaces/invitations/components/invite-member-dialog/event-access-section";
import { InviteMemberFeedback } from "@/modules/workspaces/invitations/components/invite-member-dialog/feedback";
import {
  InviteMemberFormFields,
  type InviteMemberRoleOption,
} from "@/modules/workspaces/invitations/components/invite-member-dialog/form-fields";
import { useInviteMemberDialogController } from "@/modules/workspaces/invitations/components/invite-member-dialog/use-invite-member-dialog-controller";

export const InviteMemberDialog = ({
  workspace,
  roles,
  disabled,
  onSuccess,
}: {
  workspace: ActiveWorkspace;
  roles: readonly InviteMemberRoleOption[];
  disabled?: boolean;
  onSuccess: () => void;
}) => {
  const t = useTranslation();
  const controller = useInviteMemberDialogController({
    workspace,
    roles,
    onSuccess,
  });

  return (
    <Dialog open={controller.open} onOpenChange={controller.onOpenChange}>
      <DialogTrigger render={<Button disabled={disabled} size="sm" />}>
        <UserPlusIcon />
        {t("members.invite.button")}
        <Kbd className="ml-1 hidden border-white/20 bg-white/15 text-white md:inline-flex">
          {t("members.invite.shortcut")}
        </Kbd>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{t("members.invite.title")}</DialogTitle>
          <DialogDescription>
            {t("members.invite.description")}
          </DialogDescription>
        </DialogHeader>
        <form
          // Native email validation would silently block submit on a malformed
          // address before the Zod guard can surface an inline error; let the
          // guard be the single source of truth.
          noValidate
          className="grid gap-4"
          aria-describedby={controller.errorDescriptionIds}
          onSubmit={(event) => {
            event.preventDefault();
            void controller.onSubmit();
          }}
        >
          <InviteMemberFormFields
            email={controller.email}
            selectedRoleId={controller.selectedRoleId}
            visibleRoles={controller.visibleRoles}
            formErrorId={controller.formErrorId}
            hasFormError={Boolean(controller.formError)}
            onEmailChange={controller.onEmailChange}
            onRoleChange={controller.onRoleChange}
          />
          {controller.showEventAccessSection ? (
            <InviteMemberEventAccessSection
              rowErrorId={controller.rowErrorId}
              rows={controller.rows}
              eventOptions={controller.eventOptions}
              eventRoles={controller.eventRoles}
              canManageInvitations={controller.canManageInvitations}
              canManageEvent={controller.canManageEvent}
              busy={controller.fetching}
              hasMoreEvents={controller.hasMoreEvents}
              loadingMoreEvents={controller.loadingMoreEvents}
              onLoadMoreEvents={controller.onLoadMoreEvents}
              allEventsBranch={controller.allEvents}
              onAddGrant={controller.onAddGrant}
              onRemoveGrant={controller.onRemoveGrant}
              onChangeRole={controller.onChangeRole}
            />
          ) : null}
          <InviteMemberFeedback
            workspaceSlug={workspace.slug}
            rowErrorId={controller.rowErrorId}
            formErrorId={controller.formErrorId}
            rowError={controller.rowError}
            formError={controller.formError}
            planLimitError={controller.planLimitError}
          />
          <DialogFooter>
            <Button
              type="submit"
              disabled={controller.fetching || !controller.selectedRoleId}
            >
              {controller.fetching
                ? t("members.invite.submitting")
                : t("members.invite.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
