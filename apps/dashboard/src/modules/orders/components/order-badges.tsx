import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import type { OrderBadgesLike } from "@/modules/orders/lib/order-presentation";
import {
  deriveOrderChips,
  ORDER_STATUS_LABEL_KEY,
  ORDER_STATUS_TONE,
  type OrderStatusValue,
} from "@/modules/orders/lib/order-presentation";

/** Lifecycle status badge for an order (stored status; spec 0032). */
export const OrderStatusBadge = ({ status }: { status: OrderStatusValue }) => {
  const t = useTranslation();
  return (
    <StatusBadge
      label={t(ORDER_STATUS_LABEL_KEY[status])}
      tone={ORDER_STATUS_TONE[status]}
      variant="outline"
    />
  );
};

/** Derived chips (needs review · N, overdue, locked, changes requested) from the API badges. */
export const OrderChipsRow = ({
  badges,
  pendingTotal,
}: {
  badges: OrderBadgesLike;
  pendingTotal: number;
}) => {
  const t = useTranslation();
  const chips = deriveOrderChips(badges, pendingTotal);
  if (chips.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {chips.map((chip) => (
        <StatusBadge
          key={chip.key}
          label={t(
            chip.labelKey,
            chip.count === undefined ? undefined : { count: chip.count },
          )}
          tone={
            chip.key === "needsReview"
              ? "warning"
              : chip.key === "overdue"
                ? "danger"
                : "neutral"
          }
          variant="soft"
        />
      ))}
    </span>
  );
};
