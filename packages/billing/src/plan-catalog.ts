import { z } from "@runsheet/validation";
import { PLANS, type PlanKey } from "./constants";

export type { PlanKey } from "./constants";

export const planKeySchema = z.enum([
  PLANS.FREE,
  PLANS.PRO,
  PLANS.SCALE,
  PLANS.ENTERPRISE,
]);

export const billingIntervalSchema = z.enum(["monthly", "yearly"]);
export type BillingInterval = z.infer<typeof billingIntervalSchema>;

export type PlanLimits = {
  activeEvents: number | null;
  attendeesPerEvent: number | null;
  guestlistsPerEvent: number | null;
  partnerOrdersPerEvent: number | null;
  workspaceUsers: number | null;
};

export type PlanFeatures = {
  basicCheckIn: boolean;
  basicQrCodes: boolean;
  csvImportExport: boolean;
  runsheetBrandingRequired: boolean;
  customEventBranding: boolean;
  emailConfirmations: boolean;
  basicAnalytics: boolean;
  guestlistFilters: boolean;
  duplicateDetection: boolean;
  approvalWorkflows: boolean;
  customFields: boolean;
  advancedOrderForms: boolean;
  reusableTemplates: boolean;
  segmentedEmails: boolean;
  customSenderName: boolean;
  advancedAnalytics: boolean;
  advancedRolesAndPermissions: boolean;
  webhooksIntegrations: boolean;
  apiAccess: boolean;
  advancedExports: boolean;
  communitySupport: boolean;
  standardSupport: boolean;
  prioritySupport: boolean;
  advancedAuditLog: boolean;
  auditExport: boolean;
  extendedAuditRetention: boolean;
  customDomain: boolean;
  multiTeamPortals: boolean;
  advancedAccessZones: boolean;
  multiVenue: boolean;
  sso: boolean;
  dedicatedSupport: boolean;
  hardwareSupport: boolean;
  customSla: boolean;
  dataProcessingReview: boolean;
  dedicatedOnboarding: boolean;
  customIntegrations: boolean;
};

export type PlanConfig = {
  planKey: PlanKey;
  displayName: string;
  prices: {
    yearlyMonthly: number;
    monthly: number;
    currency: "eur";
  };
  stripePriceEnvKeys: {
    yearly: string | null;
    monthly: string | null;
  };
  limits: PlanLimits;
  features: PlanFeatures;
};

const falseFeatures: PlanFeatures = {
  basicCheckIn: false,
  basicQrCodes: false,
  csvImportExport: false,
  runsheetBrandingRequired: false,
  customEventBranding: false,
  emailConfirmations: false,
  basicAnalytics: false,
  guestlistFilters: false,
  duplicateDetection: false,
  approvalWorkflows: false,
  customFields: false,
  advancedOrderForms: false,
  reusableTemplates: false,
  segmentedEmails: false,
  customSenderName: false,
  advancedAnalytics: false,
  advancedRolesAndPermissions: false,
  webhooksIntegrations: false,
  apiAccess: false,
  advancedExports: false,
  communitySupport: false,
  standardSupport: false,
  prioritySupport: false,
  advancedAuditLog: false,
  auditExport: false,
  extendedAuditRetention: false,
  customDomain: false,
  multiTeamPortals: false,
  advancedAccessZones: false,
  multiVenue: false,
  sso: false,
  dedicatedSupport: false,
  hardwareSupport: false,
  customSla: false,
  dataProcessingReview: false,
  dedicatedOnboarding: false,
  customIntegrations: false,
};

const withFeatures = (
  enabled: readonly (keyof PlanFeatures)[],
): PlanFeatures => {
  const features = { ...falseFeatures };
  for (const key of enabled) features[key] = true;
  return features;
};

export const PLAN_CATALOG = {
  [PLANS.FREE]: {
    planKey: PLANS.FREE,
    displayName: "Free",
    prices: { yearlyMonthly: 0, monthly: 0, currency: "eur" },
    stripePriceEnvKeys: { yearly: null, monthly: null },
    limits: {
      activeEvents: 1,
      attendeesPerEvent: 50,
      guestlistsPerEvent: 2,
      partnerOrdersPerEvent: 3,
      workspaceUsers: 1,
    },
    features: withFeatures([
      "basicCheckIn",
      "basicQrCodes",
      "csvImportExport",
      "runsheetBrandingRequired",
      "communitySupport",
    ]),
  },
  [PLANS.PRO]: {
    planKey: PLANS.PRO,
    displayName: "Pro",
    prices: { yearlyMonthly: 49_00, monthly: 59_00, currency: "eur" },
    stripePriceEnvKeys: {
      yearly: "STRIPE_PRICE_PRO_YEARLY",
      monthly: "STRIPE_PRICE_PRO_MONTHLY",
    },
    limits: {
      activeEvents: 5,
      attendeesPerEvent: 750,
      guestlistsPerEvent: 10,
      partnerOrdersPerEvent: 25,
      workspaceUsers: 10,
    },
    features: withFeatures([
      "basicCheckIn",
      "basicQrCodes",
      "csvImportExport",
      "customEventBranding",
      "emailConfirmations",
      "basicAnalytics",
      "guestlistFilters",
      "duplicateDetection",
      "standardSupport",
    ]),
  },
  [PLANS.SCALE]: {
    planKey: PLANS.SCALE,
    displayName: "Scale",
    prices: { yearlyMonthly: 149_00, monthly: 199_00, currency: "eur" },
    stripePriceEnvKeys: {
      yearly: "STRIPE_PRICE_SCALE_YEARLY",
      monthly: "STRIPE_PRICE_SCALE_MONTHLY",
    },
    limits: {
      activeEvents: null,
      attendeesPerEvent: 5000,
      guestlistsPerEvent: null,
      partnerOrdersPerEvent: null,
      workspaceUsers: null,
    },
    features: withFeatures([
      "basicCheckIn",
      "basicQrCodes",
      "csvImportExport",
      "customEventBranding",
      "emailConfirmations",
      "basicAnalytics",
      "guestlistFilters",
      "duplicateDetection",
      "approvalWorkflows",
      "customFields",
      "advancedOrderForms",
      "reusableTemplates",
      "segmentedEmails",
      "customSenderName",
      "advancedAnalytics",
      "advancedRolesAndPermissions",
      "webhooksIntegrations",
      "apiAccess",
      "advancedExports",
      "prioritySupport",
    ]),
  },
  [PLANS.ENTERPRISE]: {
    planKey: PLANS.ENTERPRISE,
    displayName: "Enterprise",
    prices: { yearlyMonthly: 499_00, monthly: 499_00, currency: "eur" },
    stripePriceEnvKeys: { yearly: null, monthly: null },
    limits: {
      activeEvents: null,
      attendeesPerEvent: null,
      guestlistsPerEvent: null,
      partnerOrdersPerEvent: null,
      workspaceUsers: null,
    },
    features: withFeatures([
      "basicCheckIn",
      "basicQrCodes",
      "csvImportExport",
      "customEventBranding",
      "emailConfirmations",
      "basicAnalytics",
      "guestlistFilters",
      "duplicateDetection",
      "approvalWorkflows",
      "customFields",
      "advancedOrderForms",
      "reusableTemplates",
      "segmentedEmails",
      "customSenderName",
      "advancedAnalytics",
      "advancedRolesAndPermissions",
      "webhooksIntegrations",
      "apiAccess",
      "advancedExports",
      "prioritySupport",
      "advancedAuditLog",
      "auditExport",
      "extendedAuditRetention",
      "customDomain",
      "multiTeamPortals",
      "advancedAccessZones",
      "multiVenue",
      "sso",
      "dedicatedSupport",
      "hardwareSupport",
      "customSla",
      "dataProcessingReview",
      "dedicatedOnboarding",
      "customIntegrations",
    ]),
  },
} as const satisfies Record<PlanKey, PlanConfig>;

export const PLAN_CATALOG_LIST: readonly PlanConfig[] = [
  PLAN_CATALOG[PLANS.FREE],
  PLAN_CATALOG[PLANS.PRO],
  PLAN_CATALOG[PLANS.SCALE],
  PLAN_CATALOG[PLANS.ENTERPRISE],
];

export const getPlanConfig = (planKey: PlanKey): PlanConfig =>
  PLAN_CATALOG[planKey];
