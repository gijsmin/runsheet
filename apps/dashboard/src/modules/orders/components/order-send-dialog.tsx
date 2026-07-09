import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { useState } from "react";
import { toast } from "sonner";
import type { OrderDetailRecord } from "@/modules/orders/api/use-order";
import { useOrderMutations } from "@/modules/orders/api/use-order-mutations";

/**
 * Send dialog (spec 0032 D10): shows the selected recipients and runs
 * `sendOrder`. Backend gate failures — the portal-field coverage copy,
 * missing template, no contacts — are product-facing messages and are shown
 * verbatim, never rewritten client-side.
 */
export const OrderSendDialog = ({
  order,
  open,
  onOpenChange,
  onSent,
}: {
  order: OrderDetailRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSent: () => void;
}) => {
  const t = useTranslation();
  const { sendOrder } = useOrderMutations();
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (!next) setErrorMessage(null);
    onOpenChange(next);
  };

  const confirm = async () => {
    if (sending) return;
    setSending(true);
    setErrorMessage(null);
    try {
      await sendOrder(order.id);
      toast.success(t("orders.send.sent"));
      onSent();
      onOpenChange(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t("orders.send.title")}
      description={t("orders.send.description")}
      confirmLabel={t("orders.send.confirm")}
      confirmingLabel={t("orders.send.sending")}
      cancelLabel={t("orders.dialogs.cancel")}
      confirming={sending}
      confirmDisabled={order.contacts.length === 0}
      onConfirm={() => void confirm()}
    >
      <div className="flex flex-col gap-3">
        {errorMessage ? (
          <AlertMessage tone="error" size="sm">
            {errorMessage}
          </AlertMessage>
        ) : null}
        <div>
          <h3 className="mb-1.5 font-medium text-foreground text-xs">
            {t("orders.send.recipientsTitle")}
          </h3>
          {order.contacts.length === 0 ? (
            <p className="text-text-3 text-xs">
              {t("orders.send.noRecipients")}
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {order.contacts.map((contact) => (
                <li
                  key={contact.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border-1 px-2.5 py-1.5 text-xs"
                >
                  <span className="min-w-0 truncate text-foreground">
                    {contact.recipientName}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {contact.isPrimary ? (
                      <StatusBadge
                        label={t("orders.portal.primaryBadge")}
                        tone="info"
                        variant="outline"
                      />
                    ) : null}
                    <span className="text-text-3">
                      {contact.recipientEmail ?? t("orders.send.noEmail")}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </ConfirmDialog>
  );
};
