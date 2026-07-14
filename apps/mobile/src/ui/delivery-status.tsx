import { DELIVERY_COPY, type DeliveryState } from "@/copy/sync-copy";
import { Status, type StatusKind } from "./status";

/** The only place a delivery state becomes an icon. */
const KIND: Record<Exclude<DeliveryState, "healthy">, StatusKind> = {
  offlinePending: "pending",
  needsAttention: "attention",
  conflict: "conflict",
};

type DeliveryStatusProps = {
  state: DeliveryState;
  /** Detail and account surfaces have room for the label; list rows do not. */
  showLabel?: boolean;
};

/** Renders nothing when healthy — a delivery in progress is not a status. */
export const DeliveryStatus = ({
  state,
  showLabel = false,
}: DeliveryStatusProps) => {
  if (state === "healthy") return null;
  const copy = DELIVERY_COPY[state];
  return (
    <Status
      accessibilityLabel={copy.accessibilityLabel}
      hideLabel={!showLabel}
      kind={KIND[state]}
      label={copy.label}
    />
  );
};
