import { useTranslation } from "@runsheet/i18n";
import {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import {
  DataTable,
  type DataTableColumnDef,
  useDataTable,
} from "@runsheet/ui/data-table";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { DataTableCountFooter } from "@/components/tables/data-table-count-footer";
import { getAppErrorDescriptionKey } from "@/lib/app-error";
import { formatAbsoluteDate } from "@/lib/format-date";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { type OrderRow, useOrders } from "@/modules/orders/api/use-orders";
import {
  OrderChipsRow,
  OrderStatusBadge,
} from "@/modules/orders/components/order-badges";
import { OrdersAccessLimited } from "@/modules/orders/components/orders-access-limited";
import {
  formatAllocationCount,
  ORDER_STATUS_LABEL_KEY,
  ORDER_STATUS_VALUES,
  type OrderStatusValue,
} from "@/modules/orders/lib/order-presentation";

const ALL = "all";

/**
 * Event-scoped order list (spec 0032 §UI Notes): DataTable with ORD-N code,
 * partner, status badge + derived chips, deadline, and allocation summary.
 * Status/partner filters run client-side on the bounded list.
 */
export const OrdersListPage = () => {
  const t = useTranslation();
  const navigate = useNavigate();
  const { event, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = event.permissions;
  const canView = permissions.includes("order.view");
  const canCreate = permissions.includes("order.create") && !isArchived;

  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [partnerFilter, setPartnerFilter] = useState<string>(ALL);

  const { orders, fetching, error, refetch } = useOrders({
    eventId: event.id,
    pause: !canView,
  });

  const partnerOptions = useMemo(() => {
    const byId = new Map<string, string>();
    for (const order of orders) byId.set(order.partner.id, order.partner.name);
    return [...byId.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [orders]);

  const rows = useMemo(
    () =>
      orders.filter(
        (order) =>
          (statusFilter === ALL || order.status === statusFilter) &&
          (partnerFilter === ALL || order.partner.id === partnerFilter),
      ),
    [orders, statusFilter, partnerFilter],
  );

  const isFiltered = statusFilter !== ALL || partnerFilter !== ALL;
  const columns = useOrdersTableColumns();

  const table = useDataTable<OrderRow>({
    name: "orders",
    rows,
    columns,
    totalCount: rows.length,
    isInitialLoading: fetching && orders.length === 0,
    error,
    refetch,
    rowComponent: Link,
    getRowProps: (row) => ({
      to: "/$workspaceSlug/events/$eventSlug/orders/$orderId",
      params: {
        workspaceSlug,
        eventSlug: event.slug,
        orderId: row.id,
      },
    }),
    mobileRow: ({ row }) => <OrderMobileRow row={row} />,
    headerClassName: "bg-surface-2 px-5 py-3 font-semibold tracking-[0.08em]",
    rowClassName: "min-h-[52px] px-5 py-3 text-xs",
    mobileRowClassName: "px-5 py-4",
  });

  if (!canView) return <OrdersAccessLimited />;

  const emptyState = {
    title: t("orders.list.emptyTitle"),
    description: t("orders.list.emptyDescription"),
  };
  const filteredEmptyState = {
    title: t("orders.list.filteredEmptyTitle"),
    description: t("orders.list.filteredEmptyDescription"),
    actions: (
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setStatusFilter(ALL);
          setPartnerFilter(ALL);
        }}
      >
        {t("orders.list.clearFilters")}
      </Button>
    ),
  };

  return (
    <WorkspaceRoot>
      <WorkspaceMain pane="main" className="flex-1">
        <WorkspacePaneTopbar
          showSidebarTrigger
          sidebarTriggerLabel={t("shell.topbar.openSidebar")}
          breadcrumbs={[{ label: t("orders.list.title") }]}
          action={
            <Button
              type="button"
              size="sm"
              disabled={!canCreate}
              title={
                canCreate
                  ? undefined
                  : isArchived
                    ? t("orders.list.createDisabledArchived")
                    : t("orders.list.createDisabledPermission")
              }
              onClick={() => {
                void navigate({
                  to: "/$workspaceSlug/events/$eventSlug/orders/new",
                  params: { workspaceSlug, eventSlug: event.slug },
                });
              }}
            >
              {t("orders.list.newOrder")}
            </Button>
          }
        />
        <WorkspacePaneBody>
          <DataTable.Root instance={table} variant="full" className="gap-0">
            <div className="flex flex-wrap items-end gap-3 border-border-1 border-b px-5 py-3">
              <div className="flex flex-col gap-1">
                <Label className="text-text-3 text-xs">
                  {t("orders.list.statusFilterLabel")}
                </Label>
                <Select
                  value={statusFilter}
                  onValueChange={(value) => setStatusFilter(value ?? ALL)}
                >
                  <SelectTrigger
                    size="sm"
                    className="w-44"
                    aria-label={t("orders.list.statusFilterLabel")}
                  >
                    <SelectValue>
                      {(value) =>
                        value === ALL || value === null
                          ? t("orders.list.allStatuses")
                          : t(ORDER_STATUS_LABEL_KEY[value as OrderStatusValue])
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>
                      {t("orders.list.allStatuses")}
                    </SelectItem>
                    {ORDER_STATUS_VALUES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {t(ORDER_STATUS_LABEL_KEY[status])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-text-3 text-xs">
                  {t("orders.list.partnerFilterLabel")}
                </Label>
                <Select
                  value={partnerFilter}
                  onValueChange={(value) => setPartnerFilter(value ?? ALL)}
                >
                  <SelectTrigger
                    size="sm"
                    className="w-52"
                    aria-label={t("orders.list.partnerFilterLabel")}
                  >
                    <SelectValue>
                      {(value) =>
                        value === ALL || value === null
                          ? t("orders.list.allPartners")
                          : (partnerOptions.find(
                              (option) => option.id === value,
                            )?.name ?? t("orders.list.allPartners"))
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>
                      {t("orders.list.allPartners")}
                    </SelectItem>
                    {partnerOptions.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DataTable.Body>
              <DataTable.ErrorState
                title={t("orders.list.errorTitle")}
                description={(err) =>
                  t(
                    getAppErrorDescriptionKey(
                      err,
                      "orders.list.errorDescription",
                    ),
                  )
                }
                retryLabel={t("orders.list.retry")}
              />
              <DataTable.EmptyState
                isFiltered={isFiltered}
                empty={emptyState}
                filtered={filteredEmptyState}
              />
              <DataTable.Table />
            </DataTable.Body>
            <DataTableCountFooter
              className="hidden px-5 py-3 text-text-3 text-xxs md:flex"
              summary={t("orders.list.showingCount", {
                shown: rows.length,
                total: orders.length,
              })}
            />
          </DataTable.Root>
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  );
};

const useOrdersTableColumns = (): DataTableColumnDef<OrderRow>[] => {
  const t = useTranslation();
  return useMemo(
    () => [
      {
        id: "order",
        header: t("orders.table.order"),
        width: "minmax(6rem,.6fr)",
        cell: ({ row }) => (
          <span className="font-medium font-mono text-foreground">
            {row.displayCode}
          </span>
        ),
      },
      {
        id: "partner",
        header: t("orders.table.partner"),
        width: "minmax(10rem,1.2fr)",
        cell: ({ row }) => <span>{row.partner.name}</span>,
      },
      {
        id: "status",
        header: t("orders.table.status"),
        width: "minmax(14rem,1.6fr)",
        skeleton: "badge",
        cell: ({ row }) => (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <OrderStatusBadge status={row.status} />
            <OrderChipsRow
              badges={row.badges}
              pendingTotal={row.pendingCounts.total}
            />
          </span>
        ),
      },
      {
        id: "deadline",
        header: t("orders.table.deadline"),
        width: "minmax(8rem,.8fr)",
        cell: ({ row }) =>
          row.deadlineAt ? (
            <span>{formatAbsoluteDate(row.deadlineAt)}</span>
          ) : (
            <span className="text-text-3">{t("orders.table.noDeadline")}</span>
          ),
      },
      {
        id: "allocations",
        header: t("orders.table.allocations"),
        width: "minmax(8rem,.8fr)",
        cell: ({ row }) => (
          <span className="text-text-2">
            {formatAllocationCount(row.itemAllocations.length, t)}
          </span>
        ),
      },
    ],
    [t],
  );
};

/** Compact mobile card: code + partner on top, status/chips + deadline below. */
const OrderMobileRow = ({ row }: { row: OrderRow }) => {
  const t = useTranslation();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium font-mono text-foreground text-xs">
          {row.displayCode}
        </span>
        <OrderStatusBadge status={row.status} />
      </div>
      <div className="text-sm text-text-1">{row.partner.name}</div>
      <div className="flex flex-wrap items-center gap-1.5 text-text-3 text-xs">
        <OrderChipsRow
          badges={row.badges}
          pendingTotal={row.pendingCounts.total}
        />
        <span>
          {row.deadlineAt
            ? formatAbsoluteDate(row.deadlineAt)
            : t("orders.table.noDeadline")}
        </span>
      </div>
    </div>
  );
};
