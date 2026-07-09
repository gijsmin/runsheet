import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { useId, useMemo, useState } from "react";
import { toast } from "sonner";
import { shortDateTime } from "@/modules/attendees/lib/attendee-detail-format";
import { useActiveEvent } from "@/modules/events/context/event-context";
import type { OrderDetailRecord } from "@/modules/orders/api/use-order";
import { useOrderMutations } from "@/modules/orders/api/use-order-mutations";
import { useOrderPortalActions } from "@/modules/orders/api/use-order-portal-actions";
import { useEventTemplatesQuery } from "@/modules/templates/api/use-event-templates-query";
import { PreviewAsOrderDialog } from "@/modules/templates/preview/preview-as-order-dialog";

/**
 * Order Portal & template tab (spec 0032): worksheet template selection with
 * preview-as-order, portal state + last-opened, invite recipients with
 * per-contact resend, one-time reveal/copy of the portal link, regenerate
 * (with the invalidation warning), and revoke.
 *
 * The revealed URL carries the bearer access key: it goes straight from the
 * mutation response to the clipboard and is never rendered, cached, or stored.
 */
export const OrderPortalTab = ({
  order,
  onChanged,
}: {
  order: OrderDetailRecord;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const { event, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = event.permissions;
  const canUpdate = permissions.includes("order.update") && !isArchived;
  const canManagePortal =
    permissions.includes("order.portal.manage") && !isArchived;

  const templateLabelId = useId();
  const { updateOrder } = useOrderMutations();
  const portalActions = useOrderPortalActions();

  const [busy, setBusy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [regenerateOpen, setRegenerateOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);

  const [{ data: templatesData }] = useEventTemplatesQuery({
    workspaceSlug,
    eventSlug: event.slug,
    templatesFilter: { includeArchived: false },
  });
  const orderPageTemplates = useMemo(
    () =>
      (templatesData?.eventBySlug?.templates ?? []).filter(
        (template) =>
          template.type === "ORDER_PAGE" && template.status === "ACTIVE",
      ),
    [templatesData],
  );

  // Dashboard-side counterpart of 0033's templateFallback: a sent order whose
  // selected template is missing/archived renders the portal fallback layout.
  const templateUnusable =
    order.status !== "DRAFT" &&
    (order.portalTemplate?.status !== "ACTIVE" ||
      order.portalTemplate.type !== "ORDER_PAGE");

  const run = async (
    action: () => Promise<unknown>,
    successMessage?: string,
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      if (successMessage) toast.success(successMessage);
      onChanged();
      setRegenerateOpen(false);
      setRevokeOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const copyPortalLink = async () => {
    if (busy) return;
    setBusy(true);
    try {
      // One-time payload: the URL flows straight to the clipboard and is
      // never held in state, cache, or storage.
      const portalUrl = await portalActions.revealPortalLink(order.id);
      if (!portalUrl) throw new Error(t("orders.portal.copyFailed"));
      await navigator.clipboard.writeText(portalUrl);
      toast.success(t("orders.portal.linkCopied"));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("orders.portal.copyFailed"),
      );
    } finally {
      setBusy(false);
    }
  };

  const portalManageReason = isArchived
    ? t("orders.actions.reasons.archived")
    : t("orders.portal.noPermission");
  const isDraft = order.status === "DRAFT";

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-2 font-semibold text-foreground text-sm">
          {t("orders.portal.templateTitle")}
        </h2>
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-2 p-4">
          {templateUnusable ? (
            <AlertMessage tone="warning" size="sm">
              {t("orders.portal.templateUnusable")}
            </AlertMessage>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label id={templateLabelId}>
              {t("orders.portal.templateLabel")}
            </Label>
            <Select
              value={order.portalTemplate?.id ?? ""}
              onValueChange={(value) => {
                if (!value || value === order.portalTemplate?.id) return;
                void run(
                  () => updateOrder(order.id, { portalTemplateId: value }),
                  t("orders.config.saved"),
                );
              }}
              disabled={!canUpdate || busy}
            >
              <SelectTrigger
                size="sm"
                className="w-full sm:w-96"
                aria-labelledby={templateLabelId}
              >
                <SelectValue>
                  {(value) =>
                    orderPageTemplates.find((template) => template.id === value)
                      ?.name ??
                    order.portalTemplate?.name ??
                    t("orders.portal.templatePlaceholder")
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {orderPageTemplates.map((template) => (
                  <SelectItem key={template.id} value={template.id}>
                    {template.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {orderPageTemplates.length === 0 ? (
              <p className="text-text-3 text-xs">
                {t("orders.portal.noTemplates")}
              </p>
            ) : null}
          </div>
          <div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!order.portalTemplate}
              title={
                order.portalTemplate
                  ? undefined
                  : t("orders.portal.templateMissing")
              }
              onClick={() => setPreviewOpen(true)}
            >
              {t("orders.portal.preview")}
            </Button>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-foreground text-sm">
          {t("orders.portal.stateTitle")}
        </h2>
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-2 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <StatusBadge
              label={
                order.portalActive
                  ? t("orders.portal.active")
                  : t("orders.portal.inactive")
              }
              tone={order.portalActive ? "success" : "neutral"}
              variant="outline"
            />
            <span className="text-text-3">
              {order.portalLastOpenedAt
                ? t("orders.portal.lastOpened", {
                    date: shortDateTime(
                      order.portalLastOpenedAt,
                      event.timezone,
                    ),
                  })
                : t("orders.portal.neverOpened")}
            </span>
          </div>
          {isDraft ? (
            <p className="text-text-3 text-xs">
              {t("orders.portal.draftHint")}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canManagePortal || busy}
                title={canManagePortal ? undefined : portalManageReason}
                onClick={() => void copyPortalLink()}
              >
                {t("orders.portal.revealLink")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canManagePortal || busy}
                title={canManagePortal ? undefined : portalManageReason}
                onClick={() => setRegenerateOpen(true)}
              >
                {t("orders.portal.regenerate")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canManagePortal || busy || !order.portalActive}
                title={canManagePortal ? undefined : portalManageReason}
                onClick={() => setRevokeOpen(true)}
              >
                {t("orders.portal.revoke")}
              </Button>
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-foreground text-sm">
          {t("orders.portal.recipientsTitle")}
        </h2>
        {order.contacts.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface-2 p-4 text-text-3 text-xs">
            {t("orders.portal.noContacts")}
          </p>
        ) : (
          <ul className="divide-y divide-border-1 overflow-hidden rounded-lg border border-border">
            {order.contacts.map((contact) => (
              <li
                key={contact.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-xs"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-foreground">
                    {contact.recipientName}
                    {contact.isPrimary ? (
                      <span className="ml-1.5 text-text-3">
                        {t("orders.portal.primaryBadge")}
                      </span>
                    ) : null}
                  </span>
                  <span className="block truncate text-text-3">
                    {contact.recipientEmail ?? t("orders.portal.noEmail")}
                  </span>
                </span>
                <span className="text-text-3">
                  {contact.inviteSentAt
                    ? t("orders.portal.inviteSentAt", {
                        date: shortDateTime(
                          contact.inviteSentAt,
                          event.timezone,
                        ),
                      })
                    : t("orders.portal.inviteNotSent")}
                </span>
                {!isDraft ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={
                      !canManagePortal || busy || !contact.recipientEmail
                    }
                    title={canManagePortal ? undefined : portalManageReason}
                    onClick={() =>
                      void run(
                        () => portalActions.resendInvite(order.id, contact.id),
                        t("orders.portal.resent"),
                      )
                    }
                  >
                    {t("orders.portal.resend")}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {order.portalTemplate ? (
        <PreviewAsOrderDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          templateId={order.portalTemplate.id}
          eventId={event.id}
        />
      ) : null}

      <ConfirmDialog
        open={regenerateOpen}
        onOpenChange={setRegenerateOpen}
        title={t("orders.portal.regenerateTitle")}
        description={t("orders.portal.regenerateDescription")}
        confirmLabel={t("orders.portal.regenerateConfirm")}
        cancelLabel={t("orders.dialogs.cancel")}
        tone="destructive"
        confirming={busy}
        onConfirm={() =>
          void run(
            () => portalActions.regenerateAccessKey(order.id),
            t("orders.portal.regenerated"),
          )
        }
      />

      <ConfirmDialog
        open={revokeOpen}
        onOpenChange={setRevokeOpen}
        title={t("orders.portal.revokeTitle")}
        description={t("orders.portal.revokeDescription")}
        confirmLabel={t("orders.portal.revokeConfirm")}
        cancelLabel={t("orders.dialogs.cancel")}
        tone="destructive"
        confirming={busy}
        onConfirm={() =>
          void run(
            () => portalActions.revokePortal(order.id),
            t("orders.portal.revoked"),
          )
        }
      />
    </div>
  );
};
