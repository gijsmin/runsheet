import type { Partner, PartnerContact } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createGroupedLoader, createNullableByIdLoader } from "./utils";

export const createPartnerByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Partner | null> =>
  createNullableByIdLoader((ids) => deps.repos.partners.findByIds({ ids }));

export const createContactsByPartnerIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, PartnerContact[]> =>
  createGroupedLoader(
    (partnerIds) => deps.repos.partnerContacts.listByPartnerIds({ partnerIds }),
    (row) => row.partnerId,
  );
