import type { TranslationKey } from "@runsheet/i18n";
import type { WorkspaceBillingUsageRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-usage";
import {
  type UsageRowFlag,
  usageRowFlag,
} from "@/modules/workspaces/billing/lib/usage-row-flag";

type UsageLimitKey =
  | "active_events"
  | "largest_event_attendees"
  | "largest_event_guestlists"
  | "largest_event_partner_orders"
  | "workspace_users";

export type UsageLimitRowViewModel = {
  key: UsageLimitKey;
  labelKey: TranslationKey;
  used: number;
  limit: number | null;
  overLimit: boolean;
  flag: UsageRowFlag;
  helpTextKey?: TranslationKey | undefined;
  subLabel?: string | null | undefined;
};

type Options = {
  showOverLimitOrdersHelper?: boolean | undefined;
};

export const buildUsageLimitRows = (
  usage: WorkspaceBillingUsageRecord,
  options: Options = {},
): UsageLimitRowViewModel[] => {
  const rows: UsageLimitRowViewModel[] = [
    createRow({
      key: "active_events",
      labelKey: "billing.limits.activeEvents",
      used: usage.activeEventsUsed,
      limit: usage.activeEventsLimit,
    }),
    createRow({
      key: "largest_event_attendees",
      labelKey: "billing.limits.largestEventAttendees",
      used: usage.largestEventAttendeesUsed,
      limit: usage.attendeesPerEventLimit,
      subLabel: usage.largestEventName ?? null,
    }),
    createRow({
      key: "largest_event_guestlists",
      labelKey: "billing.limits.largestEventGuestlists",
      used: usage.largestEventGuestlistsUsed,
      limit: usage.guestlistsPerEventLimit,
    }),
    createRow({
      key: "largest_event_partner_orders",
      labelKey: "billing.limits.largestEventPartnerOrders",
      used: usage.largestEventPartnerOrdersUsed,
      limit: usage.partnerOrdersPerEventLimit,
      helpTextKey: options.showOverLimitOrdersHelper
        ? "billing.overLimit.row.orders"
        : undefined,
    }),
    createRow({
      key: "workspace_users",
      labelKey: "billing.limits.workspaceUsers",
      used: usage.workspaceUsersUsed,
      limit: usage.workspaceUsersLimit,
    }),
  ];

  return rows.sort((left, right) => {
    if (left.overLimit === right.overLimit) return 0;
    return left.overLimit ? -1 : 1;
  });
};

const createRow = ({
  key,
  labelKey,
  used,
  limit,
  helpTextKey,
  subLabel,
}: Omit<UsageLimitRowViewModel, "flag" | "overLimit">) => {
  const flag = usageRowFlag(used, limit);
  return {
    key,
    labelKey,
    used,
    limit,
    overLimit: flag === "over_limit",
    flag,
    helpTextKey,
    subLabel,
  };
};
