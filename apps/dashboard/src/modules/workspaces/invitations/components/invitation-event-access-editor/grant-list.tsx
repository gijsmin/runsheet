import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { Trash2Icon } from "lucide-react";
import { CompactSelect } from "@/components/drawer/drawer-section";
import {
  eventSwatchClassName,
  formatEventDateLabel,
} from "@/modules/events/lib/format-event-display";
import { InvitationEventAccessStaleBadge } from "@/modules/workspaces/invitations/components/invitation-event-access-editor/stale-badge";
import type {
  DrawerRoleOption,
  GrantHandlers,
  InvitationEventAccessClassifier,
  InvitationEventAccessRow,
} from "@/modules/workspaces/invitations/components/invitation-event-access-editor/types";
import { classifyInvitationEventGrant } from "@/modules/workspaces/invitations/lib/classify-invitation-event-grant";

export const InvitationEventGrantList = ({
  rows,
  eventRoles,
  canManageInvitations,
  canManageEvent,
  busy,
  classifyRow = classifyInvitationEventGrant,
  onRemoveGrant,
  onChangeRole,
}: {
  rows: readonly InvitationEventAccessRow[];
  eventRoles: readonly DrawerRoleOption[];
  canManageInvitations: boolean;
  canManageEvent: (eventId: string) => boolean;
  busy: boolean | undefined;
  classifyRow?: InvitationEventAccessClassifier | undefined;
  onRemoveGrant: GrantHandlers["onRemoveGrant"];
  onChangeRole: GrantHandlers["onChangeRole"];
}) => {
  const t = useTranslation();

  if (rows.length === 0) return null;

  return (
    <div className="mb-3 overflow-hidden rounded-lg border border-border-1 bg-surface">
      {rows.map((row) => {
        const classification = classifyRow(row);
        const stale = classification.kind !== "valid";
        const manageable = canManageInvitations && canManageEvent(row.event.id);
        return (
          <div
            key={`${row.event.id}:${row.role.id}`}
            className={cn(
              "grid gap-x-3 gap-y-2 border-border-1 border-b px-3 py-2.5 last:border-b-0",
              "grid-cols-[22px_minmax(0,1fr)_28px]",
              "[grid-template-areas:'swatch_name_remove'_'role_role_role']",
              "sm:grid-cols-[22px_minmax(0,1fr)_150px_28px] sm:items-center",
              "sm:[grid-template-areas:'swatch_name_role_remove']",
              stale && "opacity-70",
            )}
          >
            <span
              className={cn(
                "mt-0.5 size-[22px] rounded-md [grid-area:swatch] sm:mt-0",
                eventSwatchClassName(row.event.id),
              )}
              aria-hidden="true"
            />
            <div className="min-w-0 [grid-area:name]">
              <div className="truncate text-xs font-medium">
                {row.event.name}
              </div>
              <div className="truncate text-or text-text-3">
                {formatEventDateLabel(row.event)}
              </div>
              {classification.kind !== "valid" ? (
                <div className="mt-1">
                  <InvitationEventAccessStaleBadge
                    classification={classification}
                  />
                </div>
              ) : null}
            </div>
            <div className="min-w-0 [grid-area:role]">
              {manageable && !stale ? (
                <CompactSelect
                  ariaLabel={t("members.eventAccess.roleLabel")}
                  value={row.role.id}
                  valueLabel={row.role.name}
                  options={eventRoles}
                  disabled={busy}
                  className="w-full"
                  onValueChange={(nextRoleId) => {
                    if (nextRoleId === row.role.id) return;
                    onChangeRole({
                      eventId: row.event.id,
                      currentRoleId: row.role.id,
                      nextRoleId,
                    });
                  }}
                />
              ) : (
                <div className="text-xs text-text-3">{row.role.name}</div>
              )}
            </div>
            <div className="self-start [grid-area:remove] sm:self-center">
              {manageable ? (
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="size-7 text-text-3 hover:text-destructive"
                  disabled={busy}
                  onClick={() =>
                    onRemoveGrant({
                      eventId: row.event.id,
                      roleId: row.role.id,
                    })
                  }
                >
                  <Trash2Icon aria-hidden="true" />
                  <span className="sr-only">
                    {t("members.eventAccess.revoke")}
                  </span>
                </Button>
              ) : (
                <span aria-hidden="true" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
