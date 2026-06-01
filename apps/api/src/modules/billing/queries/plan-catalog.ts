import type { QueryResolvers } from "@generated/resolvers";
import { PLAN_CATALOG_LIST, PLANS } from "@runsheet/billing";
import { toPlanGraphQL } from "../mapper";

// Enterprise is contact-only and is not part of the self-service catalog.
// The dashboard's EnterprisePlanCard uses static i18n copy; mutations
// already reject Enterprise targets. Keep PLAN_CATALOG_LIST as the
// complete server-side reference (used by activity logging, mappers,
// and seed data), but only expose the self-service plans via GraphQL.
export const planCatalogResolver: NonNullable<
  QueryResolvers["planCatalog"]
> = () =>
  PLAN_CATALOG_LIST.filter((plan) => plan.planKey !== PLANS.ENTERPRISE).map(
    toPlanGraphQL,
  );
