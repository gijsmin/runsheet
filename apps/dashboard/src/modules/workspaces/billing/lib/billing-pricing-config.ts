import type { TranslationKey } from "@runsheet/i18n";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";

export type SelfServicePlanKey = Extract<PlanKey, "FREE" | "PRO" | "SCALE">;

type BillingComparisonRow = {
  labelKey: TranslationKey;
  freeKey: TranslationKey;
  proKey: TranslationKey;
  scaleKey: TranslationKey;
  enterpriseKey: TranslationKey;
};

export type BillingComparisonSection = {
  titleKey: TranslationKey;
  rows: BillingComparisonRow[];
};

export const SELF_SERVICE_PLAN_KEYS = ["FREE", "PRO", "SCALE"] as const;

// Enterprise is contact-only — it is intentionally absent here so it never
// appears as a selectable row in the change-plan modal. The modal carries a
// separate footer "Need custom limits?" link to expose the Enterprise
// contact affordance.
export const CHANGE_PLAN_OPTION_KEYS = [
  "FREE",
  "PRO",
  "SCALE",
] as const satisfies readonly SelfServicePlanKey[];

export const PLAN_NAME_KEYS = {
  FREE: "billing.plans.free.name",
  PRO: "billing.plans.pro.name",
  SCALE: "billing.plans.scale.name",
  ENTERPRISE: "billing.plans.enterprise.name",
} as const satisfies Record<PlanKey, TranslationKey>;

export const getPlanNameKey = (planKey: PlanKey): TranslationKey =>
  PLAN_NAME_KEYS[planKey];

// Public pricing copy is intentionally curated. Do not derive this comparison
// from PLAN_CATALOG.features or hidden/future feature flags, and do not list
// product capabilities as card benefits until they are actually implemented.
export const PLAN_CARD_COPY: Record<
  SelfServicePlanKey,
  {
    descriptionKey: TranslationKey;
    bulletKeys: TranslationKey[];
    extraBulletCount?: number;
  }
> = {
  FREE: {
    descriptionKey: "billing.plans.free.tagline",
    bulletKeys: [
      "billing.plans.free.bullets.activeEvent",
      "billing.plans.free.bullets.attendees",
      "billing.plans.free.bullets.partnerOrders",
      "billing.plans.free.bullets.branding",
      "billing.plans.free.bullets.support",
    ],
  },
  PRO: {
    descriptionKey: "billing.plans.pro.tagline",
    bulletKeys: [
      "billing.plans.pro.bullets.activeEvents",
      "billing.plans.pro.bullets.attendees",
      "billing.plans.pro.bullets.partnerOrders",
      "billing.plans.pro.bullets.workspaceUsers",
      "billing.plans.pro.bullets.branding",
    ],
  },
  SCALE: {
    descriptionKey: "billing.plans.scale.tagline",
    bulletKeys: [
      "billing.plans.scale.bullets.activeEvents",
      "billing.plans.scale.bullets.attendees",
      "billing.plans.scale.bullets.partnerOrders",
      "billing.plans.scale.bullets.workspaceUsers",
      "billing.plans.scale.bullets.support",
    ],
  },
};

// The public comparison table is curated and intentionally short. It has
// exactly three sections — Limits, Branding, Support. Roadmap features
// (SSO, custom domain, hardware, audit, API access, webhooks, integrations,
// dedicated onboarding, etc.) are NOT rendered here until they ship.
export const BILLING_COMPARISON_SECTIONS: BillingComparisonSection[] = [
  {
    titleKey: "billing.comparison.sections.limits",
    rows: [
      {
        labelKey: "billing.limits.activeEvents",
        freeKey: "billing.comparison.values.one",
        proKey: "billing.comparison.values.five",
        scaleKey: "billing.limits.unlimitedLabel",
        enterpriseKey: "billing.comparison.values.custom",
      },
      {
        labelKey: "billing.limits.attendeesPerEvent",
        freeKey: "billing.comparison.values.fifty",
        proKey: "billing.comparison.values.sevenHundredFifty",
        scaleKey: "billing.comparison.values.fiveThousand",
        enterpriseKey: "billing.comparison.values.custom",
      },
      {
        labelKey: "billing.limits.workspaceUsers",
        freeKey: "billing.comparison.values.one",
        proKey: "billing.comparison.values.ten",
        scaleKey: "billing.limits.unlimitedLabel",
        enterpriseKey: "billing.comparison.values.custom",
      },
      {
        labelKey: "billing.limits.guestlistsPerEvent",
        freeKey: "billing.comparison.values.two",
        proKey: "billing.comparison.values.ten",
        scaleKey: "billing.limits.unlimitedLabel",
        enterpriseKey: "billing.comparison.values.custom",
      },
      {
        labelKey: "billing.limits.partnerOrdersPerEvent",
        freeKey: "billing.comparison.values.three",
        proKey: "billing.comparison.values.twentyFive",
        scaleKey: "billing.limits.unlimitedLabel",
        enterpriseKey: "billing.comparison.values.custom",
      },
    ],
  },
  {
    titleKey: "billing.comparison.sections.branding",
    rows: [
      {
        labelKey: "billing.comparison.rows.attendeeBranding",
        freeKey: "billing.comparison.values.required",
        proKey: "billing.comparison.values.removable",
        scaleKey: "billing.comparison.values.removable",
        enterpriseKey: "billing.comparison.values.removable",
      },
      {
        labelKey: "billing.comparison.rows.customEventBranding",
        freeKey: "billing.comparison.values.notIncluded",
        proKey: "billing.comparison.values.included",
        scaleKey: "billing.comparison.values.included",
        enterpriseKey: "billing.comparison.values.included",
      },
    ],
  },
  {
    titleKey: "billing.comparison.sections.support",
    rows: [
      {
        labelKey: "billing.comparison.rows.supportLevel",
        freeKey: "billing.comparison.values.helpCenter",
        proKey: "billing.comparison.values.standardSupport",
        scaleKey: "billing.comparison.values.prioritySupport",
        enterpriseKey: "billing.comparison.values.quotedSupport",
      },
    ],
  },
];

export const ENTERPRISE_CONTACT_COPY = {
  titleKey: "billing.plans.enterprise.callout.title",
  bodyKey: "billing.plans.enterprise.callout.body",
  metaKey: "billing.plans.enterprise.callout.meta",
  replyKey: "billing.plans.enterprise.callout.reply",
  bulletKeys: [
    "billing.plans.enterprise.callout.bullets.everythingInScale",
    "billing.plans.enterprise.callout.bullets.attendeeLimits",
    "billing.plans.enterprise.callout.bullets.activeEventLimits",
    "billing.plans.enterprise.callout.bullets.partnerOrderLimits",
    "billing.plans.enterprise.callout.bullets.workspaceUserLimits",
    "billing.plans.enterprise.callout.bullets.quotedSetup",
  ],
} as const satisfies {
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  metaKey: TranslationKey;
  replyKey: TranslationKey;
  bulletKeys: readonly TranslationKey[];
};
