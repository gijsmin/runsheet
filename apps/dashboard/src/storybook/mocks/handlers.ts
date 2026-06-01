import { delay, HttpResponse, graphql as mswGraphql } from "msw";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { WorkspaceBillingRecord } from "@/modules/workspaces/billing/api/use-workspace-billing";
import type { WorkspaceBillingUsageRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-usage";
import {
  createMockGuestlist,
  createMockPlan,
  createMockWorkspaceBilling,
  createMockWorkspaceBillingUsage,
} from "@/storybook/mocks/factories";

type GuestlistsPageHandlerOptions = {
  guestlists?: GuestlistRecord[] | undefined;
  billing?: WorkspaceBillingRecord | undefined;
  usage?: WorkspaceBillingUsageRecord | undefined;
  plans?: PlanCatalogEntry[] | undefined;
};

export const createGuestlistsPageHandlers = (
  options: GuestlistsPageHandlerOptions = {},
) => [
  mswGraphql.query("Guestlists", () =>
    HttpResponse.json({
      data: {
        guestlists: options.guestlists ?? [
          createMockGuestlist(),
          createMockGuestlist({
            id: "guestlist_press",
            name: "Press",
            slug: "press",
            codePrefix: "PRS",
            description: "Journalists, photographers, and media guests.",
            color: "#0EA5E9",
            sortOrder: 1,
            customFields: [],
          }),
        ],
      },
    }),
  ),
  mswGraphql.query("WorkspaceBilling", () =>
    HttpResponse.json({
      data: {
        workspaceBilling: options.billing ?? createMockWorkspaceBilling(),
      },
    }),
  ),
  mswGraphql.query("WorkspaceBillingUsage", () =>
    HttpResponse.json({
      data: {
        workspaceBillingUsage:
          options.usage ?? createMockWorkspaceBillingUsage(),
      },
    }),
  ),
  mswGraphql.query("PlanCatalog", () =>
    HttpResponse.json({
      data: {
        planCatalog: options.plans ?? [
          createMockPlan({
            key: "FREE",
            displayName: "Free",
            monthlyPriceCents: 0,
            yearlyMonthlyPriceCents: 0,
            limits: {
              activeEvents: 1,
              attendeesPerEvent: 100,
              guestlistsPerEvent: 2,
              partnerOrdersPerEvent: 0,
              workspaceUsers: 3,
            },
          }),
          createMockPlan(),
        ],
      },
    }),
  ),
];

export const createGuestlistsPageErrorHandlers = () => [
  mswGraphql.query("Guestlists", () =>
    HttpResponse.json({
      data: null,
      errors: [
        {
          message: "Unable to load guestlists",
          extensions: { code: "INTERNAL_SERVER_ERROR" },
        },
      ],
    }),
  ),
  ...createGuestlistsPageHandlers({
    guestlists: [],
  }).slice(1),
];

export const createGuestlistsPageLoadingHandlers = () => [
  mswGraphql.query("Guestlists", async () => {
    await delay("infinite");
    return HttpResponse.json({
      data: {
        guestlists: [],
      },
    });
  }),
  ...createGuestlistsPageHandlers({
    guestlists: [],
  }).slice(1),
];
