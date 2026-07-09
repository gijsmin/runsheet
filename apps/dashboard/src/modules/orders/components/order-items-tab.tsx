import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useActiveEvent } from "@/modules/events/context/event-context";
import type { OrderDetailRecord } from "@/modules/orders/api/use-order";
import { useOrderItemRequestMutations } from "@/modules/orders/api/use-order-item-request-mutations";
import {
  type OrderAttendeeItemRequestRow,
  type OrderScopedItemRequestRow,
  useOrderItemRequests,
} from "@/modules/orders/api/use-order-review";
import { DeclineNoteDialog } from "@/modules/orders/components/decline-note-dialog";

type RequestRow = OrderAttendeeItemRequestRow | OrderScopedItemRequestRow;

/**
 * Order Items & services tab (spec 0032): allocation counters plus the two
 * labeled review queues — per-person requests grouped per attendee and
 * order-scoped service rows. Approve/decline(+note)/revoke/restore run
 * through the order item-request mutations; order-scoped rows never get an
 * issue action (fulfillment is future by design).
 */
export const OrderItemsTab = ({
  order,
  onChanged,
}: {
  order: OrderDetailRecord;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const { event, isArchived } = useActiveEvent();
  const permissions = event.permissions;
  const canViewItems = permissions.includes("item.view");
  const canReview = permissions.includes("item.approve") && !isArchived;

  const { attendeeItemRequests, orderItemRequests, fetching, error, refetch } =
    useOrderItemRequests({ orderId: order.id, pause: !canViewItems });
  const mutations = useOrderItemRequestMutations();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [decliningId, setDecliningId] = useState<string | null>(null);

  const attendeeGroups = useMemo(() => {
    const groups = new Map<
      string,
      { label: string; rows: OrderAttendeeItemRequestRow[] }
    >();
    for (const row of attendeeItemRequests) {
      const key = row.attendee?.id ?? "unknown";
      const label = row.attendee
        ? `${row.attendee.displayId} · ${row.attendee.name}`
        : "";
      const group = groups.get(key) ?? { label, rows: [] };
      group.rows.push(row);
      groups.set(key, group);
    }
    return [...groups.values()];
  }, [attendeeItemRequests]);

  if (!canViewItems) {
    return (
      <AlertMessage tone="warning" size="sm">
        {t("orders.itemsTab.accessLimited")}
      </AlertMessage>
    );
  }
  if (
    fetching &&
    attendeeItemRequests.length === 0 &&
    orderItemRequests.length === 0
  ) {
    return (
      <div className="grid place-items-center p-8">
        <Spinner />
      </div>
    );
  }
  if (error) {
    return (
      <AlertMessage tone="error" size="sm">
        {t("orders.itemsTab.errorTitle")} {error.message}
      </AlertMessage>
    );
  }

  const disabledReason = isArchived
    ? t("orders.review.archived")
    : t("orders.review.noPermission");

  const run = async (rowId: string, action: () => Promise<unknown>) => {
    if (busyId) return;
    setBusyId(rowId);
    try {
      await action();
      refetch();
      onChanged();
      setDecliningId(null);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusyId(null);
    }
  };

  const renderRow = (row: RequestRow) => {
    const assigned = row.assignedItem;
    const actions: {
      key: string;
      label: string;
      onClick: () => void;
    }[] = [];
    if (assigned.status === "PENDING" || assigned.status === "DECLINED") {
      actions.push({
        key: "approve",
        label: t("orders.itemsTab.approve"),
        onClick: () =>
          void run(assigned.id, () =>
            mutations.approveItemRequests(order.id, [assigned.id]),
          ),
      });
    }
    if (assigned.status === "PENDING") {
      actions.push({
        key: "decline",
        label: t("orders.itemsTab.decline"),
        onClick: () => setDecliningId(assigned.id),
      });
    }
    if (assigned.status === "APPROVED") {
      actions.push({
        key: "revoke",
        label: t("orders.itemsTab.revoke"),
        onClick: () =>
          void run(assigned.id, () =>
            mutations.revokeItemRequests(order.id, [assigned.id]),
          ),
      });
    }
    if (assigned.status === "REVOKED") {
      actions.push({
        key: "restore",
        label: t("orders.itemsTab.restore"),
        onClick: () =>
          void run(assigned.id, () =>
            mutations.restoreItemRequests(order.id, [assigned.id]),
          ),
      });
    }

    return (
      <li
        key={assigned.id}
        className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-xs"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-foreground">
            {assigned.item.name}
          </span>
          {assigned.eventDate ? (
            <span className="block truncate text-text-3">
              {assigned.eventDate.name}
            </span>
          ) : null}
        </span>
        <ItemRequestStatusBadge status={assigned.status} />
        {assigned.reviewNote ? (
          <span className="basis-full text-text-3">
            {t("orders.itemsTab.reviewNote", { note: assigned.reviewNote })}
          </span>
        ) : null}
        <span className="flex items-center gap-1.5">
          {actions.map((action) => (
            <Button
              key={action.key}
              type="button"
              size="sm"
              variant="outline"
              disabled={!canReview || busyId !== null}
              title={canReview ? undefined : disabledReason}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </span>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {order.itemAllocations.length > 0 ? (
        <section>
          <h2 className="mb-2 font-semibold text-foreground text-sm">
            {t("orders.itemsTab.allocationsTitle")}
          </h2>
          <ul className="divide-y divide-border-1 overflow-hidden rounded-lg border border-border">
            {order.itemAllocations.map((allocation) => (
              <li
                key={allocation.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-xs"
              >
                <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                  {allocation.item.name}
                </span>
                <span className="text-text-3">
                  {allocation.scope === "ATTENDEE"
                    ? t("orders.itemsTab.scopeAttendee")
                    : t("orders.itemsTab.scopeOrder")}
                </span>
                <span className="text-text-3">
                  {allocation.eventDate?.name ??
                    t("orders.itemsTab.allocationAnyDate")}
                </span>
                <span className="text-text-2">
                  {t("orders.itemsTab.allocationUsage", {
                    approved: allocation.counters.approved,
                    pending: allocation.counters.pending,
                    limit: allocation.limit,
                  })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="font-semibold text-foreground text-sm">
          {t("orders.itemsTab.perPersonTitle")}
        </h2>
        <p className="mb-2 text-text-3 text-xs">
          {t("orders.itemsTab.perPersonDescription")}
        </p>
        {attendeeGroups.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface-2 p-4 text-text-3 text-xs">
            {t("orders.itemsTab.perPersonEmpty")}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {attendeeGroups.map((group) => (
              <div
                key={group.label}
                className="overflow-hidden rounded-lg border border-border"
              >
                <div className="border-border-1 border-b bg-surface-2 px-4 py-2 font-medium text-foreground text-xs">
                  {group.label}
                </div>
                <ul className="divide-y divide-border-1">
                  {group.rows.map(renderRow)}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-semibold text-foreground text-sm">
          {t("orders.itemsTab.orderScopedTitle")}
        </h2>
        <p className="mb-2 text-text-3 text-xs">
          {t("orders.itemsTab.orderScopedDescription")}
        </p>
        {orderItemRequests.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface-2 p-4 text-text-3 text-xs">
            {t("orders.itemsTab.orderScopedEmpty")}
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <ul className="divide-y divide-border-1">
              {orderItemRequests.map(renderRow)}
            </ul>
          </div>
        )}
      </section>

      <DeclineNoteDialog
        open={decliningId !== null}
        onOpenChange={(open) => {
          if (!open) setDecliningId(null);
        }}
        busy={busyId !== null}
        onConfirm={(note) => {
          if (!decliningId) return;
          void run(decliningId, () =>
            mutations.declineItemRequests(order.id, [decliningId], note),
          );
        }}
      />
    </div>
  );
};

const ItemRequestStatusBadge = ({
  status,
}: {
  status: RequestRow["assignedItem"]["status"];
}) => {
  const t = useTranslation();
  switch (status) {
    case "APPROVED":
      return (
        <StatusBadge
          label={t("orders.itemsTab.statusApproved")}
          tone="success"
          variant="outline"
        />
      );
    case "DECLINED":
      return (
        <StatusBadge
          label={t("orders.itemsTab.statusDeclined")}
          tone="danger"
          variant="outline"
        />
      );
    case "REVOKED":
      return (
        <StatusBadge
          label={t("orders.itemsTab.statusRevoked")}
          tone="neutral"
          variant="outline"
        />
      );
    default:
      return (
        <StatusBadge
          label={t("orders.itemsTab.statusPending")}
          tone="warning"
          variant="outline"
        />
      );
  }
};
