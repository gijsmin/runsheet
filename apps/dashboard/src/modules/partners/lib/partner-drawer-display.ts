import { describeLastUpdated } from "@/modules/partners/lib/format-last-updated";

type PartnerDrawerDisplayTranslationKey =
  | "partners.fields.optional"
  | "partners.table.lastUpdatedNow"
  | "partners.table.lastUpdatedHoursOne"
  | "partners.table.lastUpdatedHours"
  | "partners.table.lastUpdatedYesterday"
  | "partners.table.lastUpdatedDays";

type Translate = (
  key: PartnerDrawerDisplayTranslationKey,
  vars?: Record<string, number | string>,
) => string;

export type PartnerActivityActorInput = {
  actorUserId: string | null;
  actorLabel: string | null;
};

export type PartnerActivityActorOption = {
  id: string;
  label: string;
  membershipId: null;
};

export const optionalPartnerFieldLabel = (label: string, t: Translate) =>
  `${label} (${t("partners.fields.optional")})`;

export const formatPartnerWebsiteDisplay = (website: string): string =>
  website
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");

export const getPartnerContactInitials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "P";

export const formatPartnerLastUpdated = (
  value: string,
  t: Translate,
  opts: { now?: Date } = {},
): string => {
  const display = describeLastUpdated(value, opts.now);
  switch (display.kind) {
    case "now":
      return t("partners.table.lastUpdatedNow");
    case "hours":
      return display.count === 1
        ? t("partners.table.lastUpdatedHoursOne")
        : t("partners.table.lastUpdatedHours", { count: display.count });
    case "yesterday":
      return t("partners.table.lastUpdatedYesterday");
    case "days":
      return t("partners.table.lastUpdatedDays", { count: display.count });
    case "absolute":
      return display.label;
  }
};

export const buildPartnerActivityActorOptions = (
  rows: readonly PartnerActivityActorInput[],
): ReadonlyMap<string, PartnerActivityActorOption> => {
  const actors = new Map<string, PartnerActivityActorOption>();
  for (const row of rows) {
    if (row.actorUserId && row.actorLabel) {
      actors.set(row.actorUserId, {
        id: row.actorUserId,
        label: row.actorLabel,
        membershipId: null,
      });
    }
  }
  return actors;
};
