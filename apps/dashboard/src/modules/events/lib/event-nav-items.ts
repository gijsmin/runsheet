import type { TranslationKey } from "@runsheet/i18n";
import {
  canManageEventSettings,
  canViewCheckIn,
  canViewEventActivity,
  canViewGuestlists,
  canViewItems,
} from "@/lib/permissions";

/** Typed `to` targets for event-scoped sidebar links (all share `{ workspaceSlug, eventSlug }` params). */
export type EventNavTo =
  | "/$workspaceSlug/events/$eventSlug"
  | "/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug"
  | "/$workspaceSlug/events/$eventSlug/templates/{-$templateId}/{-$tab}"
  | "/$workspaceSlug/events/$eventSlug/briefings"
  | "/$workspaceSlug/events/$eventSlug/check-in/{-$attendeeId}"
  | "/$workspaceSlug/events/$eventSlug/reports"
  | "/$workspaceSlug/events/$eventSlug/activity"
  | "/$workspaceSlug/events/$eventSlug/settings"
  | "/$workspaceSlug/events/$eventSlug/settings/guestlists/{-$guestlistId}/{-$tab}"
  | "/$workspaceSlug/events/$eventSlug/settings/items/{-$itemId}/{-$tab}"
  | "/$workspaceSlug/events/$eventSlug/settings/memberships";

/** A nested child link rendered under an expandable nav item. */
export type EventNavLeaf = {
  key: string;
  labelKey: TranslationKey;
  to: EventNavTo;
};

/** A single nav row, optionally expandable with nested child links. */
export type EventNavEntry =
  | { kind: "item"; key: string; labelKey: TranslationKey; to: EventNavTo }
  | {
      kind: "nested";
      key: string;
      labelKey: TranslationKey;
      to: EventNavTo;
      children: EventNavLeaf[];
    };

/** A sidebar group; a `null` label renders the group without a muted header. */
export type EventNavGroup = {
  key: string;
  labelKey: TranslationKey | null;
  entries: EventNavEntry[];
};

const item = (
  key: string,
  labelKey: TranslationKey,
  to: EventNavTo,
): EventNavEntry => ({ kind: "item", key, labelKey, to });

/**
 * Builds the grouped event sidebar nav. Placeholder sections stay visible to any
 * viewer with `event.view`; only Activity and the expandable Settings entry
 * (General + Memberships sub-pages) are gated by their existing event-scoped
 * permission keys (nav visibility is convenience — the backend stays
 * authoritative). Groups with no visible entries are dropped.
 */
export const buildEventNavGroups = (
  permissionKeys: readonly string[],
): EventNavGroup[] => {
  const operations: EventNavEntry[] = [];
  if (canViewCheckIn(permissionKeys)) {
    operations.push(
      item(
        "check-in",
        "events.shell.nav.checkIn",
        "/$workspaceSlug/events/$eventSlug/check-in/{-$attendeeId}",
      ),
    );
  }
  if (canViewEventActivity(permissionKeys)) {
    operations.push(
      item(
        "activity",
        "events.shell.nav.activity",
        "/$workspaceSlug/events/$eventSlug/activity",
      ),
    );
  }

  const manage: EventNavEntry[] = [
    item(
      "reports",
      "events.shell.nav.reports",
      "/$workspaceSlug/events/$eventSlug/reports",
    ),
  ];
  // Settings hosts event configuration sub-pages. Viewers may reach General and
  // Members in read-only mode; Guestlists and Items use their own view keys.
  const settingsChildren: EventNavLeaf[] = [];
  if (canManageEventSettings(permissionKeys)) {
    settingsChildren.push({
      key: "settings-general",
      labelKey: "events.shell.nav.settingsGeneral",
      to: "/$workspaceSlug/events/$eventSlug/settings",
    });
  }
  if (canViewGuestlists(permissionKeys)) {
    settingsChildren.push({
      key: "settings-guestlists",
      labelKey: "events.shell.nav.guestlists",
      to: "/$workspaceSlug/events/$eventSlug/settings/guestlists/{-$guestlistId}/{-$tab}",
    });
  }
  if (canViewItems(permissionKeys)) {
    settingsChildren.push({
      key: "settings-items",
      labelKey: "events.shell.nav.items",
      to: "/$workspaceSlug/events/$eventSlug/settings/items/{-$itemId}/{-$tab}",
    });
  }
  if (canManageEventSettings(permissionKeys)) {
    settingsChildren.push({
      key: "settings-memberships",
      labelKey: "events.shell.nav.settingsMemberships",
      to: "/$workspaceSlug/events/$eventSlug/settings/memberships",
    });
  }
  if (settingsChildren.length > 0) {
    manage.push({
      kind: "nested",
      key: "settings",
      labelKey: "events.shell.nav.settings",
      to: "/$workspaceSlug/events/$eventSlug/settings",
      children: settingsChildren,
    });
  }

  const groups: EventNavGroup[] = [
    {
      key: "primary",
      labelKey: null,
      entries: [
        item(
          "overview",
          "events.shell.nav.overview",
          "/$workspaceSlug/events/$eventSlug",
        ),
        item(
          "attendees",
          "events.shell.nav.attendees",
          "/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug",
        ),
      ],
    },
    {
      key: "resources",
      labelKey: "events.shell.nav.group.resources",
      entries: [
        item(
          "briefings",
          "events.shell.nav.briefings",
          "/$workspaceSlug/events/$eventSlug/briefings",
        ),
        item(
          "templates",
          "events.shell.nav.templates",
          "/$workspaceSlug/events/$eventSlug/templates/{-$templateId}/{-$tab}",
        ),
      ],
    },
    {
      key: "operations",
      labelKey: "events.shell.nav.group.operations",
      entries: operations,
    },
    {
      key: "manage",
      labelKey: "events.shell.nav.group.manage",
      entries: manage,
    },
  ];

  return groups.filter((group) => group.entries.length > 0);
};
