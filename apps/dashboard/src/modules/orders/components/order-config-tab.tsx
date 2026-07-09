import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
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
import { useId, useMemo, useState } from "react";
import { toast } from "sonner";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";
import type { OrderDetailRecord } from "@/modules/orders/api/use-order";
import {
  type UpdateOrderInput,
  useOrderMutations,
} from "@/modules/orders/api/use-order-mutations";
import {
  allowedAllocationScopes,
  type OrderAllocationScope,
} from "@/modules/orders/lib/order-allocation-scope";
import { usePartnerDetail } from "@/modules/partners/api/use-partner-detail";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type AllocationDraft = {
  key: string;
  itemId: string;
  eventDateId: string | null;
  scope: OrderAllocationScope;
  limit: string;
};

const NO_DATE = "__any__";

/** ISO timestamp → `datetime-local` input value (browser-local). */
const isoToLocalInput = (iso: string | null): string => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/**
 * Order Configuration tab (spec 0032 §UI Notes Configuration): contacts,
 * allowed guestlists, the allocation editor (scope constrained by each item's
 * assignment_scope), and the order settings. Saves via `updateOrder` with the
 * full desired sets — the backend diffs collections server-side.
 */
export const OrderConfigTab = ({
  order,
  onChanged,
}: {
  order: OrderDetailRecord;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const workspace = useActiveWorkspace();
  const { event, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = event.permissions;
  const canEdit = permissions.includes("order.update") && !isArchived;
  const canReadContacts =
    workspace.permissions.includes("partner.view") &&
    workspace.permissions.includes("partner.contacts.view");

  const deadlineId = useId();
  const maxAttendeesId = useId();
  const instructionsId = useId();

  const { updateOrder } = useOrderMutations();
  const { partner } = usePartnerDetail({
    partnerId: order.partner.id,
    pause: !canReadContacts,
  });
  const [{ data: itemsData }] = useEventItemsQuery({
    workspaceSlug,
    eventSlug: event.slug,
    eventId: event.id,
    itemsFilter: { status: "ACTIVE" },
    pause: !permissions.includes("item.view"),
  });

  const partnerContacts = useMemo(
    () =>
      (partner?.contacts ?? []).filter(
        (contact) => contact.status === "ACTIVE",
      ),
    [partner],
  );
  const guestlists = useMemo(
    () =>
      (itemsData?.guestlists ?? []).filter(
        (guestlist) => guestlist.status === "ACTIVE",
      ),
    [itemsData],
  );
  const allocatableItems = useMemo(
    () =>
      (itemsData?.eventBySlug?.items ?? []).filter(
        (item) =>
          item.status === "ACTIVE" &&
          allowedAllocationScopes(item.assignmentScope).length > 0,
      ),
    [itemsData],
  );

  // Draft state initialized once from the loaded order (order.id is fixed for
  // the lifetime of this tab instance; a successful save refetches into parity).
  const [contactIds, setContactIds] = useState<string[]>(() =>
    order.contacts.map((contact) => contact.partnerContactId),
  );
  const [guestlistIds, setGuestlistIds] = useState<string[]>(() =>
    order.guestlistAccess.map((guestlist) => guestlist.id),
  );
  const [allocations, setAllocations] = useState<AllocationDraft[]>(() =>
    order.itemAllocations.map((allocation) => ({
      key: allocation.id,
      itemId: allocation.item.id,
      eventDateId: allocation.eventDate?.id ?? null,
      scope: allocation.scope,
      limit: String(allocation.limit),
    })),
  );
  const [deadline, setDeadline] = useState(() =>
    isoToLocalInput(order.deadlineAt),
  );
  const [approvalMode, setApprovalMode] = useState(order.approvalMode);
  const [maxAttendees, setMaxAttendees] = useState(
    order.maxAttendees === null ? "" : String(order.maxAttendees),
  );
  const [allowEdits, setAllowEdits] = useState(order.allowEditsAfterSubmit);
  const [instructions, setInstructions] = useState(order.instructions ?? "");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggle = (list: string[], id: string): string[] =>
    list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id];

  const save = async () => {
    if (!canEdit || saving) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      const input: UpdateOrderInput = {
        approvalMode,
        deadlineAt: deadline ? new Date(deadline).toISOString() : null,
        maxAttendees: maxAttendees ? Number(maxAttendees) : null,
        allowEditsAfterSubmit: allowEdits,
        instructions: instructions.trim() || null,
        partnerContactIds: contactIds,
        guestlistIds,
        allocations: allocations
          .filter((draft) => draft.itemId !== "")
          .map((draft) => ({
            itemId: draft.itemId,
            eventDateId: draft.eventDateId,
            scope: draft.scope,
            limit: Number(draft.limit) || 0,
          })),
      };
      await updateOrder(order.id, input);
      toast.success(t("orders.config.saved"));
      onChanged();
    } catch (error) {
      // Backend validation copy (reduce-below-usage, scope compatibility, …)
      // is product-facing; show it verbatim.
      setErrorMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {!canEdit ? (
        <AlertMessage tone="warning" size="sm">
          {isArchived
            ? t("orders.config.readOnlyArchived")
            : t("orders.config.readOnlyPermission")}
        </AlertMessage>
      ) : null}
      {errorMessage ? (
        <AlertMessage tone="error" size="sm">
          {errorMessage}
        </AlertMessage>
      ) : null}

      <section>
        <h2 className="font-semibold text-foreground text-sm">
          {t("orders.config.contactsTitle")}
        </h2>
        <p className="mb-2 text-text-3 text-xs">
          {t("orders.config.contactsDescription")}
        </p>
        {partnerContacts.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface-2 p-4 text-text-3 text-xs">
            {t("orders.config.noPartnerContacts")}
          </p>
        ) : (
          <ul className="divide-y divide-border-1 overflow-hidden rounded-lg border border-border">
            {partnerContacts.map((contact) => {
              const name =
                `${contact.firstName} ${contact.lastName ?? ""}`.trim();
              return (
                <li
                  key={contact.id}
                  className="flex items-center gap-3 px-4 py-2.5 text-xs"
                >
                  <Checkbox
                    checked={contactIds.includes(contact.id)}
                    onCheckedChange={() =>
                      setContactIds((current) => toggle(current, contact.id))
                    }
                    disabled={!canEdit}
                    aria-label={name}
                  />
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                    {name}
                  </span>
                  <span className="truncate text-text-3">
                    {contact.email ?? t("orders.portal.noEmail")}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-semibold text-foreground text-sm">
          {t("orders.config.guestlistsTitle")}
        </h2>
        <p className="mb-2 text-text-3 text-xs">
          {t("orders.config.guestlistsDescription")}
        </p>
        {guestlists.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface-2 p-4 text-text-3 text-xs">
            {t("orders.config.noGuestlists")}
          </p>
        ) : (
          <ul className="divide-y divide-border-1 overflow-hidden rounded-lg border border-border">
            {guestlists.map((guestlist) => (
              <li
                key={guestlist.id}
                className="flex items-center gap-3 px-4 py-2.5 text-xs"
              >
                <Checkbox
                  checked={guestlistIds.includes(guestlist.id)}
                  onCheckedChange={() =>
                    setGuestlistIds((current) => toggle(current, guestlist.id))
                  }
                  disabled={!canEdit}
                  aria-label={guestlist.name}
                />
                <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                  {guestlist.name}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-semibold text-foreground text-sm">
          {t("orders.config.allocationsTitle")}
        </h2>
        <p className="mb-2 text-text-3 text-xs">
          {t("orders.config.allocationsDescription")}
        </p>
        <div className="flex flex-col gap-2">
          {allocations.map((draft, index) => {
            const item = allocatableItems.find(
              (entry) => entry.id === draft.itemId,
            );
            const scopes = item
              ? allowedAllocationScopes(item.assignmentScope)
              : (["ATTENDEE", "ORDER"] as const);
            return (
              <div
                key={draft.key}
                className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-surface-2 p-3"
              >
                <div className="flex min-w-48 flex-1 flex-col gap-1">
                  <Label className="text-text-3 text-xs">
                    {t("orders.config.itemLabel")}
                  </Label>
                  <Select
                    value={draft.itemId}
                    onValueChange={(value) => {
                      if (!value) return;
                      const nextItem = allocatableItems.find(
                        (entry) => entry.id === value,
                      );
                      const nextScopes = nextItem
                        ? allowedAllocationScopes(nextItem.assignmentScope)
                        : [];
                      setAllocations((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index
                            ? {
                                ...entry,
                                itemId: value,
                                scope: nextScopes.includes(entry.scope)
                                  ? entry.scope
                                  : (nextScopes[0] ?? entry.scope),
                              }
                            : entry,
                        ),
                      );
                    }}
                    disabled={!canEdit}
                  >
                    <SelectTrigger
                      size="sm"
                      className="w-full"
                      aria-label={t("orders.config.itemLabel")}
                    >
                      <SelectValue>
                        {(value) =>
                          allocatableItems.find((entry) => entry.id === value)
                            ?.name ??
                          item?.name ??
                          t("orders.config.itemPlaceholder")
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {allocatableItems.map((entry) => (
                        <SelectItem key={entry.id} value={entry.id}>
                          {entry.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex w-36 flex-col gap-1">
                  <Label className="text-text-3 text-xs">
                    {t("orders.config.scopeLabel")}
                  </Label>
                  <Select
                    value={draft.scope}
                    onValueChange={(value) => {
                      if (value !== "ATTENDEE" && value !== "ORDER") return;
                      setAllocations((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, scope: value }
                            : entry,
                        ),
                      );
                    }}
                    disabled={!canEdit || scopes.length <= 1}
                  >
                    <SelectTrigger
                      size="sm"
                      className="w-full"
                      aria-label={t("orders.config.scopeLabel")}
                    >
                      <SelectValue>
                        {(value) =>
                          value === "ORDER"
                            ? t("orders.config.scopeOrder")
                            : t("orders.config.scopeAttendee")
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {scopes.map((scope) => (
                        <SelectItem key={scope} value={scope}>
                          {scope === "ORDER"
                            ? t("orders.config.scopeOrder")
                            : t("orders.config.scopeAttendee")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex w-44 flex-col gap-1">
                  <Label className="text-text-3 text-xs">
                    {t("orders.config.dateLabel")}
                  </Label>
                  <Select
                    value={draft.eventDateId ?? NO_DATE}
                    onValueChange={(value) => {
                      setAllocations((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index
                            ? {
                                ...entry,
                                eventDateId:
                                  value === NO_DATE ? null : (value ?? null),
                              }
                            : entry,
                        ),
                      );
                    }}
                    disabled={!canEdit}
                  >
                    <SelectTrigger
                      size="sm"
                      className="w-full"
                      aria-label={t("orders.config.dateLabel")}
                    >
                      <SelectValue>
                        {(value) =>
                          value === NO_DATE || value === null
                            ? t("orders.config.anyDate")
                            : (event.dates.find((date) => date.id === value)
                                ?.name ?? t("orders.config.anyDate"))
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_DATE}>
                        {t("orders.config.anyDate")}
                      </SelectItem>
                      {event.dates.map((date) => (
                        <SelectItem key={date.id} value={date.id}>
                          {date.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex w-24 flex-col gap-1">
                  <Label className="text-text-3 text-xs">
                    {t("orders.config.limitLabel")}
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={draft.limit}
                    onChange={(changeEvent) => {
                      const value = changeEvent.target.value;
                      setAllocations((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, limit: value }
                            : entry,
                        ),
                      );
                    }}
                    disabled={!canEdit}
                    aria-label={t("orders.config.limitLabel")}
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={!canEdit}
                  onClick={() =>
                    setAllocations((current) =>
                      current.filter((_, entryIndex) => entryIndex !== index),
                    )
                  }
                >
                  {t("orders.config.removeAllocation")}
                </Button>
              </div>
            );
          })}
          <div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!canEdit || allocatableItems.length === 0}
              title={
                allocatableItems.length === 0
                  ? t("orders.config.noItems")
                  : undefined
              }
              onClick={() => {
                const firstItem = allocatableItems[0];
                if (!firstItem) return;
                const [firstScope] = allowedAllocationScopes(
                  firstItem.assignmentScope,
                );
                setAllocations((current) => [
                  ...current,
                  {
                    key: `new-${Date.now()}-${current.length}`,
                    itemId: firstItem.id,
                    eventDateId: null,
                    scope: firstScope ?? "ATTENDEE",
                    limit: "1",
                  },
                ]);
              }}
            >
              {t("orders.config.addAllocation")}
            </Button>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-foreground text-sm">
          {t("orders.config.settingsTitle")}
        </h2>
        <div className="grid gap-4 rounded-lg border border-border bg-surface-2 p-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={deadlineId}>
              {t("orders.config.deadlineLabel")}
            </Label>
            <Input
              id={deadlineId}
              type="datetime-local"
              value={deadline}
              onChange={(changeEvent) => setDeadline(changeEvent.target.value)}
              disabled={!canEdit}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t("orders.config.approvalModeLabel")}</Label>
            <Select
              value={approvalMode}
              onValueChange={(value) => {
                if (value === "MANUAL_REVIEW" || value === "AUTO_APPROVAL")
                  setApprovalMode(value);
              }}
              disabled={!canEdit}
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
            <Label htmlFor={maxAttendeesId}>
              {t("orders.config.maxAttendeesLabel")}
            </Label>
            <Input
              id={maxAttendeesId}
              type="number"
              min={1}
              value={maxAttendees}
              placeholder={t("orders.config.maxAttendeesPlaceholder")}
              onChange={(changeEvent) =>
                setMaxAttendees(changeEvent.target.value)
              }
              disabled={!canEdit}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <Label>{t("orders.config.allowEditsLabel")}</Label>
              <p className="text-text-3 text-xs">
                {t("orders.config.allowEditsDescription")}
              </p>
            </div>
            <Switch
              checked={allowEdits}
              onCheckedChange={setAllowEdits}
              disabled={!canEdit}
              aria-label={t("orders.config.allowEditsLabel")}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor={instructionsId}>
              {t("orders.config.instructionsLabel")}
            </Label>
            <Textarea
              id={instructionsId}
              rows={4}
              value={instructions}
              placeholder={t("orders.config.instructionsPlaceholder")}
              onChange={(changeEvent) =>
                setInstructions(changeEvent.target.value)
              }
              disabled={!canEdit}
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <Button
          type="button"
          disabled={!canEdit || saving}
          onClick={() => void save()}
        >
          {saving ? t("orders.config.saving") : t("orders.config.save")}
        </Button>
      </div>
    </div>
  );
};
