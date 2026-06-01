import { describe, expect, it } from "vitest";
import {
  canArchiveItems,
  canChangePlan,
  canCreateItems,
  canEditEventSettings,
  canManageBilling,
  canManageEventMembers,
  canManageEventSettings,
  canOpenBillingPortal,
  canReorderItems,
  canRestoreItems,
  canUpdateItems,
  canViewBilling,
  canViewEventActivity,
  canViewInvoices,
  canViewItems,
  canViewWorkspaceMembers,
  canViewWorkspaceSettings,
} from "@/lib/permissions";

describe("workspace permission helpers", () => {
  it("shows members only when the viewer has workspace member view permission", () => {
    expect(canViewWorkspaceMembers(["workspace.members.view"])).toBe(true);
    expect(canViewWorkspaceMembers(["workspace.view"])).toBe(false);
  });

  it("shows settings when the viewer can view the workspace", () => {
    expect(canViewWorkspaceSettings(["workspace.view"])).toBe(true);
    expect(canViewWorkspaceSettings(["workspace.manage_settings"])).toBe(true);
    expect(canViewWorkspaceSettings(["workspace.update"])).toBe(true);
    expect(canViewWorkspaceSettings(["workspace.members.view"])).toBe(false);
  });
});

describe("item permission helpers", () => {
  it("recognises item-definition permissions exactly", () => {
    const keys = [
      "item.view",
      "item.create",
      "item.update",
      "item.archive",
      "item.restore",
      "item.reorder",
    ];
    expect(canViewItems(keys)).toBe(true);
    expect(canCreateItems(keys)).toBe(true);
    expect(canUpdateItems(keys)).toBe(true);
    expect(canArchiveItems(keys)).toBe(true);
    expect(canRestoreItems(keys)).toBe(true);
    expect(canReorderItems(keys)).toBe(true);
  });

  it("does not treat future item-use permissions as definition permissions", () => {
    const keys = ["item.activity.view", "item.delete"];
    expect(canViewItems(keys)).toBe(false);
    expect(canCreateItems(keys)).toBe(false);
    expect(canUpdateItems(keys)).toBe(false);
    expect(canArchiveItems(keys)).toBe(false);
    expect(canRestoreItems(keys)).toBe(false);
    expect(canReorderItems(keys)).toBe(false);
  });
});

describe("workspace billing permission helpers", () => {
  it("recognises workspace.billing.view", () => {
    expect(canViewBilling(["workspace.billing.view"])).toBe(true);
    expect(canViewBilling(["workspace.billing.change_plan"])).toBe(false);
    expect(canViewBilling([])).toBe(false);
  });

  it("recognises workspace.billing.manage", () => {
    expect(canManageBilling(["workspace.billing.manage"])).toBe(true);
    expect(canManageBilling(["workspace.billing.view"])).toBe(false);
  });

  it("recognises workspace.billing.change_plan", () => {
    expect(canChangePlan(["workspace.billing.change_plan"])).toBe(true);
    expect(canChangePlan(["workspace.billing.view"])).toBe(false);
  });

  it("recognises workspace.billing.open_portal", () => {
    expect(canOpenBillingPortal(["workspace.billing.open_portal"])).toBe(true);
    expect(canOpenBillingPortal(["workspace.billing.manage"])).toBe(false);
  });

  it("recognises workspace.billing.view_invoices", () => {
    expect(canViewInvoices(["workspace.billing.view_invoices"])).toBe(true);
    expect(canViewInvoices(["workspace.billing.view"])).toBe(false);
  });

  it("treats Admin (view + view_invoices, no manage/change_plan/open_portal) as the read-only billing viewer", () => {
    const adminPermissions = [
      "workspace.billing.view",
      "workspace.billing.view_invoices",
    ];
    expect(canViewBilling(adminPermissions)).toBe(true);
    expect(canViewInvoices(adminPermissions)).toBe(true);
    expect(canManageBilling(adminPermissions)).toBe(false);
    expect(canChangePlan(adminPermissions)).toBe(false);
    expect(canOpenBillingPortal(adminPermissions)).toBe(false);
  });
});

describe("event nav permission helpers", () => {
  it("shows the Settings nav for event viewers and settings or members managers", () => {
    expect(canManageEventSettings(["event.view"])).toBe(true);
    expect(canManageEventSettings(["event.settings.manage"])).toBe(true);
    expect(canManageEventSettings(["event.members.manage"])).toBe(true);
    expect(
      canManageEventSettings(["event.settings.manage", "event.members.manage"]),
    ).toBe(true);
  });

  it("hides the Settings nav without event view or a manage permission", () => {
    expect(canManageEventSettings([])).toBe(false);
  });

  it("shows the Activity nav only for the event-scoped activity key", () => {
    expect(canViewEventActivity(["event.activity.view"])).toBe(true);
    expect(canViewEventActivity(["event.view"])).toBe(false);
    expect(canViewEventActivity(["activity.view"])).toBe(false);
    expect(canViewEventActivity([])).toBe(false);
  });

  it("gates Memberships management on event.members.manage", () => {
    expect(canManageEventMembers(["event.members.manage"])).toBe(true);
    expect(canManageEventMembers(["event.settings.manage"])).toBe(false);
    expect(canManageEventMembers([])).toBe(false);
  });

  it("enables General edits only with both event.settings.manage and event.update", () => {
    // The backend authorizes identity/image/date edits with `event.update`; the
    // Settings surface additionally requires `event.settings.manage`, so editing
    // is offered only when the viewer holds both keys.
    expect(
      canEditEventSettings(["event.settings.manage", "event.update"]),
    ).toBe(true);
    expect(canEditEventSettings(["event.settings.manage"])).toBe(false);
    expect(canEditEventSettings(["event.update"])).toBe(false);
    expect(canEditEventSettings([])).toBe(false);
  });
});
