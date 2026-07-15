/** An item from the event's catalog, as stored on the device. */
export type CatalogItem = {
  id: string;
  name: string;
  category: string;
  color: string | null;
  icon: string | null;
  /** `specific_dates` requires a date on assignment; `not_date_specific` forbids one. */
  appliesToMode: string;
  status: string;
  /** Event dates this item may be assigned against. Empty for a date-less item. */
  dateIds: readonly string[];
  /** Target guestlists. EMPTY MEANS EVERY GUESTLIST — the server's rule, not a bug. */
  guestlistIds: readonly string[];
  /** `UNLIMITED` | `TOTAL` | `PER_DATE` — feeds the add sheet's availability. */
  quantityLimitMode: string;
  quantityLimit: number | null;
  /** PER_DATE overrides; a date without an entry falls back to quantityLimit. */
  dateLimits: readonly { eventDateId: string; limit: number }[];
};

/** The server's per-unit status. Issuance is `issuedAt`, not a status. */
export type AssignedItemStatus =
  | "PENDING"
  | "APPROVED"
  | "DECLINED"
  | "REVOKED";

/** One assigned unit as stored on the device. */
export type AssignedUnit = {
  /** Server uuid, or a client uuid while the assign is unacknowledged. */
  id: string;
  itemId: string;
  itemName: string;
  itemCategory: string;
  itemColor: string | null;
  eventDateId: string | null;
  status: AssignedItemStatus;
  issuedAt: string | null;
  createdAt: string;
  /** Local intent the server hasn't applied yet; "assign" means it has no server id. */
  pendingOp: string | null;
};
