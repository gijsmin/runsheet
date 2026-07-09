import { useTranslation } from "@runsheet/i18n";
import { TemplateRenderer } from "@runsheet/template-renderer/react";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useState } from "react";
import {
  useOrdersForPicker,
  useOrderTemplatePreview,
} from "../api/use-order-template-preview";

type PreviewAsOrderDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateId: string;
  eventId: string;
};

/**
 * "Preview as order" for a saved order_page template (spec 0032): selecting an
 * order renders the template through the shared order resolution the portal
 * uses — display blocks fully resolved, the six functional blocks as labeled
 * static stand-ins (no interactivity).
 */
export const PreviewAsOrderDialog = ({
  open,
  onOpenChange,
  templateId,
  eventId,
}: PreviewAsOrderDialogProps) => {
  const t = useTranslation();
  const { state, run, reset } = useOrderTemplatePreview();
  const [orderId, setOrderId] = useState("");
  const { rows, fetching } = useOrdersForPicker({ eventId, pause: !open });

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      reset();
      setOrderId("");
    }
    onOpenChange(next);
  };

  const handleSelect = (id: string | null) => {
    if (!id) return;
    setOrderId(id);
    void run(templateId, id);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-4 p-5 sm:max-w-5xl">
        <DialogHeader className="gap-1.5">
          <DialogTitle>{t("templates.preview.orderTitle")}</DialogTitle>
          <DialogDescription>
            {t("templates.preview.orderDescription")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label>{t("templates.preview.orderLabel")}</Label>
          <Select
            value={orderId}
            onValueChange={handleSelect}
            disabled={fetching && rows.length === 0}
          >
            <SelectTrigger
              size="sm"
              className="w-full"
              aria-label={t("templates.preview.orderLabel")}
            >
              <SelectValue>
                {(value) => {
                  const row = rows.find((entry) => entry.id === value);
                  return row
                    ? `${row.displayCode} · ${row.partner.name}`
                    : t("templates.preview.orderPlaceholder");
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {rows.map((row) => (
                <SelectItem key={row.id} value={row.id}>
                  {row.displayCode} · {row.partner.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!fetching && rows.length === 0 ? (
            <p className="text-text-3 text-xs">
              {t("templates.preview.noOrders")}
            </p>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-hidden rounded-md border border-border-1">
          {state.kind === "idle" ? (
            <div className="grid min-h-40 place-items-center p-6 text-center text-sm text-text-3">
              {t("templates.preview.orderSelectPrompt")}
            </div>
          ) : state.kind === "loading" ? (
            <div className="grid min-h-40 place-items-center p-6">
              <Spinner />
            </div>
          ) : state.kind === "ok" ? (
            <TemplateRenderer model={state.model} surface="dialog" />
          ) : (
            <div className="p-4">
              <AlertMessage tone="error" size="sm">
                {state.message ?? t("templates.preview.errorFallback")}
              </AlertMessage>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
