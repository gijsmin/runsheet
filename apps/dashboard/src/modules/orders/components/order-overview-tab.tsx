import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import { Label } from "@runsheet/ui/components/ui/label";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { toast } from "sonner";
import { formatAbsoluteDate } from "@/lib/format-date";
import { shortDateTime } from "@/modules/attendees/lib/attendee-detail-format";
import { useActiveEvent } from "@/modules/events/context/event-context";
import type { OrderDetailRecord } from "@/modules/orders/api/use-order";
import { useOrderMutations } from "@/modules/orders/api/use-order-mutations";
import { OrderSendDialog } from "@/modules/orders/components/order-send-dialog";
import {
  getOrderActionAvailability,
  type OrderLifecycleAction,
} from "@/modules/orders/lib/order-actions";

const ACTION_LABEL_KEY: Record<OrderLifecycleAction, TranslationKey> = {
  send: "orders.actions.send",
  approve: "orders.actions.approve",
  decline: "orders.actions.decline",
  requestChanges: "orders.actions.requestChanges",
  reopen: "orders.actions.reopen",
  close: "orders.actions.close",
  delete: "orders.actions.delete",
};

const ACTION_CAPTION_KEY: Record<OrderLifecycleAction, TranslationKey> = {
  send: "orders.actions.sendCaption",
  approve: "orders.actions.approveCaption",
  decline: "orders.actions.declineCaption",
  requestChanges: "orders.actions.requestChangesCaption",
  reopen: "orders.actions.reopenCaption",
  close: "orders.actions.closeCaption",
  delete: "orders.actions.deleteCaption",
};

type ConfirmableAction = "decline" | "reopen" | "close" | "delete";

/**
 * Order Overview tab (spec 0032): status details, pending counters, and the
 * lifecycle actions with visible disabled-reasons — the approve button carries
 * the backend's pending-children reason built from the same counters.
 */
export const OrderOverviewTab = ({
  order,
  onChanged,
}: {
  order: OrderDetailRecord;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const { event, workspaceSlug, isArchived } = useActiveEvent();
  const mutations = useOrderMutations();

  const [busyAction, setBusyAction] = useState<OrderLifecycleAction | null>(
    null,
  );
  const [confirming, setConfirming] = useState<ConfirmableAction | null>(null);
  const [sendOpen, setSendOpen] = useState(false);
  const [changesOpen, setChangesOpen] = useState(false);
  const [changesMessage, setChangesMessage] = useState("");
  const changesMessageId = useId();

  const actions = getOrderActionAvailability({
    status: order.status,
    permissions: event.permissions,
    isArchived,
    pendingCounts: order.pendingCounts,
    t,
  });

  const run = async (
    action: OrderLifecycleAction,
    mutate: () => Promise<unknown>,
  ) => {
    if (busyAction) return;
    setBusyAction(action);
    try {
      await mutate();
      onChanged();
      setConfirming(null);
      setChangesOpen(false);
      if (action === "delete") {
        void navigate({
          to: "/$workspaceSlug/events/$eventSlug/orders",
          params: { workspaceSlug, eventSlug: event.slug },
        });
      }
    } catch (error) {
      // Backend gate errors are product-facing copy; show them verbatim.
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setBusyAction(null);
    }
  };

  const onAction = (action: OrderLifecycleAction) => {
    switch (action) {
      case "send":
        setSendOpen(true);
        return;
      case "approve":
        void run("approve", () => mutations.approveOrder(order.id));
        return;
      case "requestChanges":
        setChangesMessage("");
        setChangesOpen(true);
        return;
      case "decline":
      case "reopen":
      case "close":
      case "delete":
        setConfirming(action);
        return;
    }
  };

  const confirmDialogFor = (action: ConfirmableAction) => {
    const copy = {
      decline: {
        title: t("orders.dialogs.decline.title"),
        description: t("orders.dialogs.decline.description"),
        confirm: t("orders.dialogs.decline.confirm"),
        destructive: true,
        mutate: () => mutations.declineOrder(order.id),
      },
      reopen: {
        title: t("orders.dialogs.reopen.title"),
        description: t("orders.dialogs.reopen.description"),
        confirm: t("orders.dialogs.reopen.confirm"),
        destructive: false,
        mutate: () => mutations.reopenOrder(order.id),
      },
      close: {
        title: t("orders.dialogs.close.title"),
        description: t("orders.dialogs.close.description"),
        confirm: t("orders.dialogs.close.confirm"),
        destructive: true,
        mutate: () => mutations.closeOrder(order.id),
      },
      delete: {
        title: t("orders.dialogs.delete.title"),
        description: t("orders.dialogs.delete.description"),
        confirm: t("orders.dialogs.delete.confirm"),
        destructive: true,
        mutate: () => mutations.deleteOrder(order.id),
      },
    }[action];

    return (
      <ConfirmDialog
        open={confirming === action}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
        title={copy.title}
        description={copy.description}
        confirmLabel={copy.confirm}
        cancelLabel={t("orders.dialogs.cancel")}
        tone={copy.destructive ? "destructive" : "default"}
        confirming={busyAction === action}
        onConfirm={() => void run(action, copy.mutate)}
      />
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {order.changesRequestedMessage && order.status === "CHANGES_REQUESTED" ? (
        <AlertMessage tone="warning" size="sm">
          <span className="font-medium">
            {t("orders.overview.changesRequestedMessage")}:
          </span>{" "}
          {order.changesRequestedMessage}
        </AlertMessage>
      ) : null}

      <section>
        <h2 className="mb-2 font-semibold text-foreground text-sm">
          {t("orders.overview.detailsTitle")}
        </h2>
        <dl className="grid gap-x-8 gap-y-2 rounded-lg border border-border bg-surface-2 p-4 text-xs sm:grid-cols-2">
          <DetailRow
            label={t("orders.overview.deadline")}
            value={
              order.deadlineAt
                ? shortDateTime(order.deadlineAt, event.timezone)
                : t("orders.overview.noDeadline")
            }
          />
          <DetailRow
            label={t("orders.overview.approvalMode")}
            value={
              order.approvalMode === "AUTO_APPROVAL"
                ? t("orders.overview.approvalModeAuto")
                : t("orders.overview.approvalModeManual")
            }
          />
          <DetailRow
            label={t("orders.overview.maxAttendees")}
            value={
              order.maxAttendees === null
                ? t("orders.overview.noMaxAttendees")
                : String(order.maxAttendees)
            }
          />
          <DetailRow
            label={t("orders.overview.allowEditsAfterSubmit")}
            value={
              order.allowEditsAfterSubmit
                ? t("orders.overview.allowed")
                : t("orders.overview.notAllowed")
            }
          />
          <DetailRow
            label={t("orders.overview.createdAt")}
            value={formatAbsoluteDate(order.createdAt)}
          />
          {order.submittedAt ? (
            <DetailRow
              label={t("orders.overview.submittedAt")}
              value={shortDateTime(order.submittedAt, event.timezone)}
            />
          ) : null}
          {order.approvedAt ? (
            <DetailRow
              label={t("orders.overview.approvedAt")}
              value={shortDateTime(order.approvedAt, event.timezone)}
            />
          ) : null}
          {order.declinedAt ? (
            <DetailRow
              label={t("orders.overview.declinedAt")}
              value={shortDateTime(order.declinedAt, event.timezone)}
            />
          ) : null}
          {order.closedAt ? (
            <DetailRow
              label={t("orders.overview.closedAt")}
              value={shortDateTime(order.closedAt, event.timezone)}
            />
          ) : null}
        </dl>
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-foreground text-sm">
          {t("orders.overview.reviewTitle")}
        </h2>
        <dl className="grid gap-x-8 gap-y-2 rounded-lg border border-border bg-surface-2 p-4 text-xs sm:grid-cols-2">
          <DetailRow
            label={t("orders.overview.pendingAttendees")}
            value={String(order.pendingCounts.pendingAttendees)}
          />
          <DetailRow
            label={t("orders.overview.pendingAttendeeItems")}
            value={String(order.pendingCounts.pendingAttendeeItems)}
          />
          <DetailRow
            label={t("orders.overview.pendingOrderItems")}
            value={String(order.pendingCounts.pendingOrderItems)}
          />
          <DetailRow
            label={t("orders.overview.pendingTotal")}
            value={String(order.pendingCounts.total)}
          />
        </dl>
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-foreground text-sm">
          {t("orders.overview.instructions")}
        </h2>
        <p className="whitespace-pre-wrap rounded-lg border border-border bg-surface-2 p-4 text-text-2 text-xs">
          {order.instructions ?? t("orders.overview.noInstructions")}
        </p>
      </section>

      {actions.length > 0 ? (
        <section>
          <h2 className="mb-2 font-semibold text-foreground text-sm">
            {t("orders.overview.actionsTitle")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {actions.map((entry) => (
              <div
                key={entry.action}
                className="flex flex-col gap-1.5 rounded-lg border border-border bg-surface-2 p-3"
              >
                <Button
                  type="button"
                  size="sm"
                  variant={
                    entry.action === "approve" || entry.action === "send"
                      ? "default"
                      : "outline"
                  }
                  disabled={!entry.enabled || busyAction !== null}
                  onClick={() => onAction(entry.action)}
                >
                  {t(ACTION_LABEL_KEY[entry.action])}
                </Button>
                <p className="text-text-3 text-xs">
                  {entry.reason ?? t(ACTION_CAPTION_KEY[entry.action])}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <OrderSendDialog
        order={order}
        open={sendOpen}
        onOpenChange={setSendOpen}
        onSent={onChanged}
      />

      {confirmDialogFor("decline")}
      {confirmDialogFor("reopen")}
      {confirmDialogFor("close")}
      {confirmDialogFor("delete")}

      <ConfirmDialog
        open={changesOpen}
        onOpenChange={setChangesOpen}
        title={t("orders.dialogs.requestChanges.title")}
        description={t("orders.dialogs.requestChanges.description")}
        confirmLabel={t("orders.dialogs.requestChanges.confirm")}
        cancelLabel={t("orders.dialogs.cancel")}
        confirming={busyAction === "requestChanges"}
        confirmDisabled={changesMessage.trim().length === 0}
        onConfirm={() =>
          void run("requestChanges", () =>
            mutations.requestOrderChanges(order.id, {
              message: changesMessage.trim(),
            }),
          )
        }
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={changesMessageId}>
            {t("orders.dialogs.requestChanges.messageLabel")}
          </Label>
          <Textarea
            id={changesMessageId}
            rows={4}
            value={changesMessage}
            placeholder={t("orders.dialogs.requestChanges.messagePlaceholder")}
            onChange={(event) => setChangesMessage(event.target.value)}
          />
          {changesMessage.trim().length === 0 ? (
            <p className="text-text-3 text-xs">
              {t("orders.dialogs.requestChanges.messageRequired")}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>
    </div>
  );
};

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt className="text-text-3">{label}</dt>
    <dd className="text-right text-foreground">{value}</dd>
  </div>
);
