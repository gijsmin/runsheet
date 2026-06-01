import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { EyeIcon, PlusIcon, UsersIcon } from "lucide-react";
import { coerceAppError } from "@/lib/app-error";
import type { EventRoleOption } from "@/modules/events/api/use-event-membership-options";
import type { EventMembershipRecord } from "@/modules/events/api/use-event-memberships-query";
import { AddEventMemberDialog } from "@/modules/events/components/add-event-member-dialog";
import { ChangeEventRoleDialog } from "@/modules/events/components/change-event-role-dialog";
import { EventMembershipRow } from "@/modules/events/components/event-membership-row";
import { RevokeEventAccessDialog } from "@/modules/events/components/revoke-event-access-dialog";
import type { mapEventMembershipSettingsError } from "@/modules/events/lib/event-membership-error-map";
import type { EventRoleChangeRetryPlan } from "@/modules/workspaces/members/lib/event-role-change-plan";

type EventMembersReadOnlyReason = "archived" | "permission";

type RoleChangeSubmitResult =
  | { kind: "changed" }
  | { kind: "partial-failure"; retryInput: EventRoleChangeRetryPlan };

type EventMembersViewProps = {
  eventName: string;
  memberships: readonly EventMembershipRecord[];
  fetching: boolean;
  loadError: unknown;
  canMutate: boolean;
  readOnlyReason: EventMembersReadOnlyReason | null;
  busy: boolean;
  candidateMembers: ReturnType<
    typeof import("@/modules/events/api/use-event-membership-options").useEventMembershipOptions
  >["members"];
  loadingOptions: boolean;
  optionsError: unknown;
  rolesForMember: (memberId: string) => EventRoleOption[];
  rolesForChangingMember: EventRoleOption[];
  addOpen: boolean;
  changing: EventMembershipRecord | null;
  removing: EventMembershipRecord | null;
  retryGrant: EventRoleChangeRetryPlan | null;
  retryGrantErrorKey: ReturnType<typeof mapEventMembershipSettingsError> | null;
  addDisabled: boolean;
  onOpenAdd: () => void;
  onCloseAdd: () => void;
  onGrant: (memberId: string, roleId: string) => Promise<void>;
  onCloseChange: () => void;
  onSelectForChange: (membership: EventMembershipRecord) => void;
  onChangeRole: (
    membership: EventMembershipRecord,
    nextRoleId: string,
  ) => Promise<RoleChangeSubmitResult>;
  onCloseRevoke: () => void;
  onSelectForRevoke: (membership: EventMembershipRecord) => void;
  onRevoke: (membership: EventMembershipRecord) => Promise<void>;
  onRetryGrant: (input: EventRoleChangeRetryPlan) => Promise<void>;
  onRetryGrantFailed: (caught: unknown) => void;
  onRetryLoad: () => void;
};

/** Pure presentational layer for Settings → Members. */
export const EventMembersView = ({
  eventName,
  memberships,
  fetching,
  loadError,
  canMutate,
  readOnlyReason,
  busy,
  candidateMembers,
  loadingOptions,
  optionsError,
  rolesForMember,
  rolesForChangingMember,
  addOpen,
  changing,
  removing,
  retryGrant,
  retryGrantErrorKey,
  addDisabled,
  onOpenAdd,
  onCloseAdd,
  onGrant,
  onCloseChange,
  onSelectForChange,
  onChangeRole,
  onCloseRevoke,
  onSelectForRevoke,
  onRevoke,
  onRetryGrant,
  onRetryGrantFailed,
  onRetryLoad,
}: EventMembersViewProps) => {
  const t = useTranslation();
  return (
    <PageShell
      canMutate={canMutate}
      addDisabled={addDisabled}
      onAdd={onOpenAdd}
    >
      {retryGrant ? (
        <AlertMessage
          tone="warning"
          size="sm"
          title={t(
            retryGrantErrorKey ??
              "events.settings.memberships.errors.partialFailure",
          )}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => {
                void onRetryGrant(retryGrant).catch((caught) =>
                  onRetryGrantFailed(coerceAppError(caught)),
                );
              }}
            >
              {t("events.settings.memberships.errors.retry")}
            </Button>
          }
        >
          {t("events.settings.memberships.errors.retryToFinish")}
        </AlertMessage>
      ) : null}

      <EventMembersCard
        memberships={memberships}
        fetching={fetching}
        error={loadError}
        canMutate={canMutate}
        readOnlyReason={readOnlyReason}
        busy={busy}
        onAdd={onOpenAdd}
        onRetry={onRetryLoad}
        onChangeRole={onSelectForChange}
        onRevoke={onSelectForRevoke}
      />

      <p className="max-w-3xl text-sm leading-6 text-text-3">
        {t("events.settings.memberships.implicitAccessNote")}
      </p>

      <AddEventMemberDialog
        open={addOpen}
        members={candidateMembers}
        rolesForMember={rolesForMember}
        busy={busy}
        loadingOptions={loadingOptions}
        optionsError={optionsError}
        onOpenChange={(open) => (open ? onOpenAdd() : onCloseAdd())}
        onSubmit={onGrant}
      />
      <ChangeEventRoleDialog
        open={changing !== null}
        eventName={eventName}
        membership={changing}
        roles={rolesForChangingMember}
        busy={busy}
        onOpenChange={(open) => {
          if (!open) onCloseChange();
        }}
        onSubmit={onChangeRole}
        onRetryGrant={onRetryGrant}
      />
      <RevokeEventAccessDialog
        open={removing !== null}
        membership={removing}
        busy={busy}
        onOpenChange={(open) => {
          if (!open) onCloseRevoke();
        }}
        onSubmit={onRevoke}
      />
    </PageShell>
  );
};

const PageShell = ({
  children,
  canMutate,
  addDisabled,
  onAdd,
}: {
  children: React.ReactNode;
  canMutate: boolean;
  addDisabled: boolean;
  onAdd: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 py-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="font-semibold text-foreground text-xl tracking-tight">
            {t("events.settings.memberships.title")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-text-2">
            {t("events.settings.memberships.subtitle")}
          </p>
        </div>
        {canMutate ? (
          <Button
            type="button"
            className="self-start md:self-auto"
            disabled={addDisabled}
            onClick={onAdd}
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t("events.settings.memberships.addMember")}
          </Button>
        ) : null}
      </header>
      {children}
    </div>
  );
};

const EventMembersCard = ({
  memberships,
  fetching,
  error,
  canMutate,
  readOnlyReason,
  busy,
  onAdd,
  onRetry,
  onChangeRole,
  onRevoke,
}: {
  memberships: readonly EventMembershipRecord[];
  fetching: boolean;
  error: unknown;
  canMutate: boolean;
  readOnlyReason: EventMembersReadOnlyReason | null;
  busy: boolean;
  onAdd: () => void;
  onRetry: () => void;
  onChangeRole: (membership: EventMembershipRecord) => void;
  onRevoke: (membership: EventMembershipRecord) => void;
}) => {
  const t = useTranslation();
  const isInitialLoading = fetching && memberships.length === 0;
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-col gap-2 border-border-1 border-b px-4 py-3 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-col gap-1 md:flex-row md:items-baseline md:gap-3">
          <h2 className="font-semibold text-foreground text-sm">
            {t("events.settings.memberships.cardTitle")}
          </h2>
          <p className="text-text-3 text-xs">
            {t("events.settings.memberships.cardDescription")}
          </p>
        </div>
        {!isInitialLoading && memberships.length > 0 ? (
          <span className="inline-flex h-7 w-fit items-center rounded-md border border-border-1 bg-surface-2 px-2.5 font-medium text-text-3 text-xs">
            {t("events.settings.memberships.memberCount", {
              count: memberships.length,
            })}
          </span>
        ) : null}
      </div>

      {readOnlyReason ? (
        <div className="flex items-start gap-3 border-border-1 border-b bg-surface-2 px-4 py-3 text-text-2 text-xs leading-5">
          <EyeIcon
            className="mt-0.5 size-4 shrink-0 text-text-3"
            aria-hidden="true"
          />
          <p>
            <span className="font-semibold text-foreground">
              {t("events.settings.memberships.readOnly.title")}
            </span>{" "}
            {readOnlyReason === "archived"
              ? t("events.settings.memberships.readOnly.archivedDescription")
              : t("events.settings.memberships.readOnly.permissionDescription")}
          </p>
        </div>
      ) : null}

      {error ? (
        <div className="border-border-1 border-b px-4 py-3">
          <AlertMessage
            size="sm"
            title={t("events.settings.memberships.errors.loadFailed")}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetry}
              >
                {t("common.refresh")}
              </Button>
            }
          >
            {t("events.settings.memberships.errors.network")}
          </AlertMessage>
        </div>
      ) : null}

      {isInitialLoading ? (
        <EventMembersSkeleton />
      ) : memberships.length === 0 ? (
        <EventMembersEmptyState canMutate={canMutate} onAdd={onAdd} />
      ) : (
        <div>
          {memberships.map((membership) => (
            <EventMembershipRow
              key={membership.id}
              membership={membership}
              canMutate={canMutate}
              busy={busy}
              onChangeRole={onChangeRole}
              onRevoke={onRevoke}
            />
          ))}
        </div>
      )}
    </section>
  );
};

const EventMembersSkeleton = () => (
  <div aria-hidden="true">
    {Array.from({ length: 3 }).map((_, index) => (
      <div
        key={`event-members-skeleton-${index}`}
        className="grid grid-cols-[minmax(0,1fr)_36px] gap-x-3 gap-y-3 border-border-1 border-t px-4 py-3 first:border-t-0 md:grid-cols-[minmax(0,1.55fr)_180px_minmax(0,1fr)_36px] md:items-center"
      >
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="grid min-w-0 flex-1 gap-2">
            <Skeleton className="h-3.5 w-40 max-w-full" />
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
        </div>
        <Skeleton className="col-span-2 h-6 w-32 rounded-full md:col-span-1" />
        <div className="col-span-2 grid gap-2 md:col-span-1">
          <Skeleton className="h-3 w-40 max-w-full" />
          <Skeleton className="h-3 w-24 max-w-full" />
        </div>
        <Skeleton className="hidden size-8 justify-self-end rounded-md md:block" />
      </div>
    ))}
  </div>
);

const EventMembersEmptyState = ({
  canMutate,
  onAdd,
}: {
  canMutate: boolean;
  onAdd: () => void;
}) => {
  const t = useTranslation();
  const action = canMutate ? (
    <Button type="button" size="sm" onClick={onAdd}>
      <PlusIcon data-icon="inline-start" aria-hidden="true" />
      {t("events.settings.memberships.addMember")}
    </Button>
  ) : undefined;

  return (
    <EmptyStateCard
      variant="plain"
      size="default"
      className="min-h-[22rem]"
      icon={UsersIcon}
      title={t("events.settings.memberships.empty.title")}
      description={t("events.settings.memberships.empty.description")}
      actions={action}
    />
  );
};
