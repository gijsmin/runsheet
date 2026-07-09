import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useOrderMutations } from "@/modules/orders/api/use-order-mutations";
import { OrdersAccessLimited } from "@/modules/orders/components/orders-access-limited";
import { usePartners } from "@/modules/partners/api/use-partners";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

/**
 * Create-order surface (spec 0032 §UI Notes Configuration): partner + basic
 * settings; contacts, guestlists, and allocations follow on the created
 * order's Configuration tab.
 */
export const OrderCreatePage = () => {
  const t = useTranslation();
  const navigate = useNavigate();
  const workspace = useActiveWorkspace();
  const { event, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = event.permissions;
  const canView = permissions.includes("order.view");
  const canCreate = permissions.includes("order.create") && !isArchived;

  const partnerLabelId = useId();
  const deadlineId = useId();
  const maxAttendeesId = useId();
  const instructionsId = useId();

  const { partners } = usePartners({
    workspaceId: workspace.id,
    filter: { status: "ACTIVE" },
    pause: !canCreate,
  });
  const { createOrder } = useOrderMutations();

  const [partnerId, setPartnerId] = useState("");
  const [approvalMode, setApprovalMode] = useState<
    "MANUAL_REVIEW" | "AUTO_APPROVAL"
  >("MANUAL_REVIEW");
  const [deadline, setDeadline] = useState("");
  const [maxAttendees, setMaxAttendees] = useState("");
  const [allowEdits, setAllowEdits] = useState(false);
  const [instructions, setInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!canView) return <OrdersAccessLimited />;

  const submit = async () => {
    if (!partnerId || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const order = await createOrder(event.id, {
        partnerId,
        approvalMode,
        deadlineAt: deadline ? new Date(deadline).toISOString() : null,
        maxAttendees: maxAttendees ? Number(maxAttendees) : null,
        allowEditsAfterSubmit: allowEdits,
        instructions: instructions.trim() || null,
      });
      if (order) {
        void navigate({
          to: "/$workspaceSlug/events/$eventSlug/orders/$orderId",
          params: {
            workspaceSlug,
            eventSlug: event.slug,
            orderId: order.id,
          },
          search: { tab: "configuration" },
        });
      }
    } catch (error) {
      // Surface the backend message verbatim (plan limit, invalid partner, …).
      setErrorMessage(error instanceof Error ? error.message : String(error));
      setSubmitting(false);
    }
  };

  return (
    <WorkspaceRoot>
      <WorkspaceMain pane="main" className="flex-1">
        <WorkspacePaneTopbar
          showSidebarTrigger
          sidebarTriggerLabel={t("shell.topbar.openSidebar")}
          breadcrumbs={[
            { label: t("orders.list.title") },
            { label: t("orders.create.title") },
          ]}
        />
        <WorkspacePaneBody className="overflow-y-auto p-5">
          <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
            <p className="text-sm text-text-2">
              {t("orders.create.description")}
            </p>
            {isArchived ? (
              <AlertMessage tone="warning" size="sm">
                {t("orders.list.createDisabledArchived")}
              </AlertMessage>
            ) : !permissions.includes("order.create") ? (
              <AlertMessage tone="warning" size="sm">
                {t("orders.list.createDisabledPermission")}
              </AlertMessage>
            ) : null}
            {errorMessage ? (
              <AlertMessage tone="error" size="sm">
                {errorMessage}
              </AlertMessage>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <Label id={partnerLabelId}>
                {t("orders.create.partnerLabel")}
              </Label>
              <Select
                value={partnerId}
                onValueChange={(value) => setPartnerId(value ?? "")}
                disabled={!canCreate}
              >
                <SelectTrigger
                  size="sm"
                  className="w-full"
                  aria-labelledby={partnerLabelId}
                >
                  <SelectValue>
                    {(value) =>
                      partners.find((partner) => partner.id === value)?.name ??
                      t("orders.create.partnerPlaceholder")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {partners.map((partner) => (
                    <SelectItem key={partner.id} value={partner.id}>
                      {partner.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {partners.length === 0 && canCreate ? (
                <p className="text-text-3 text-xs">
                  {t("orders.create.noPartners")}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>{t("orders.config.approvalModeLabel")}</Label>
                <Select
                  value={approvalMode}
                  onValueChange={(value) => {
                    if (value === "MANUAL_REVIEW" || value === "AUTO_APPROVAL")
                      setApprovalMode(value);
                  }}
                  disabled={!canCreate}
                >
                  <SelectTrigger
                    size="sm"
                    className="w-full"
                    aria-label={t("orders.config.approvalModeLabel")}
                  >
                    <SelectValue>
                      {(value) =>
                        value === "AUTO_APPROVAL"
                          ? t("orders.config.approvalModeAuto")
                          : t("orders.config.approvalModeManual")
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MANUAL_REVIEW">
                      {t("orders.config.approvalModeManual")}
                    </SelectItem>
                    <SelectItem value="AUTO_APPROVAL">
                      {t("orders.config.approvalModeAuto")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={deadlineId}>
                  {t("orders.config.deadlineLabel")}
                </Label>
                <Input
                  id={deadlineId}
                  type="datetime-local"
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  disabled={!canCreate}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={maxAttendeesId}>
                  {t("orders.config.maxAttendeesLabel")}
                </Label>
                <Input
                  id={maxAttendeesId}
                  type="number"
                  min={1}
                  value={maxAttendees}
                  placeholder={t("orders.config.maxAttendeesPlaceholder")}
                  onChange={(event) => setMaxAttendees(event.target.value)}
                  disabled={!canCreate}
                />
              </div>
              <div className="flex items-center justify-between gap-3 sm:col-span-2">
                <div>
                  <Label>{t("orders.config.allowEditsLabel")}</Label>
                  <p className="text-text-3 text-xs">
                    {t("orders.config.allowEditsDescription")}
                  </p>
                </div>
                <Switch
                  checked={allowEdits}
                  onCheckedChange={setAllowEdits}
                  disabled={!canCreate}
                  aria-label={t("orders.config.allowEditsLabel")}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={instructionsId}>
                {t("orders.config.instructionsLabel")}
              </Label>
              <Textarea
                id={instructionsId}
                rows={4}
                value={instructions}
                placeholder={t("orders.config.instructionsPlaceholder")}
                onChange={(event) => setInstructions(event.target.value)}
                disabled={!canCreate}
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void navigate({
                    to: "/$workspaceSlug/events/$eventSlug/orders",
                    params: { workspaceSlug, eventSlug: event.slug },
                  });
                }}
              >
                {t("orders.create.cancel")}
              </Button>
              <Button
                type="button"
                disabled={!canCreate || !partnerId || submitting}
                onClick={() => void submit()}
              >
                {submitting
                  ? t("orders.create.creating")
                  : t("orders.create.submit")}
              </Button>
            </div>
          </div>
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  );
};
