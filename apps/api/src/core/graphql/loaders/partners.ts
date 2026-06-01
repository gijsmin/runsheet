import type { Partner, PartnerContact } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { groupBy, mapById } from "./utils";

export const createPartnerByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Partner | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.partners.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });

export const createContactsByPartnerIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, PartnerContact[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.partnerContacts.listByPartnerIds({
      partnerIds: keys,
    });
    const grouped = groupBy(rows, (row) => row.partnerId);
    return keys.map((id) => grouped.get(id) ?? []);
  });
