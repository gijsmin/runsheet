import type {
  OrderContact,
  OrderGuestlistAccess,
  OrderItemAllocation,
} from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createGroupedLoader } from "./utils";

/** Batches an order's contact selections (with send snapshots). */
export const createOrderContactsByOrderIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, OrderContact[]> =>
  createGroupedLoader(
    (orderIds) => deps.repos.orderContacts.listByOrderIds({ orderIds }),
    (row) => row.orderId,
  );

/** Batches an order's allowed-guestlist grants. */
export const createOrderGuestlistAccessByOrderIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, OrderGuestlistAccess[]> =>
  createGroupedLoader(
    (orderIds) => deps.repos.orderGuestlistAccess.listByOrderIds({ orderIds }),
    (row) => row.orderId,
  );

/** Batches an order's item allocation slots. */
export const createOrderItemAllocationsByOrderIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, OrderItemAllocation[]> =>
  createGroupedLoader(
    (orderIds) => deps.repos.orderItemAllocations.listByOrderIds({ orderIds }),
    (row) => row.orderId,
  );
