export const STORYBOOK_ROUTE = "/demo/events/spring-gala/settings/guestlists";

export const STORYBOOK_WORKSPACE_PERMISSIONS = [
  "workspace.view",
  "workspace.update",
  "workspace.members.view",
  "workspace.members.invite",
  "workspace.billing.view",
  "workspace.billing.manage",
  "workspace.billing.change_plan",
  "workspace.billing.open_portal",
  "workspace.billing.view_invoices",
] as const;

export const STORYBOOK_EVENT_PERMISSIONS = [
  "event.view",
  "event.settings.manage",
  "event.update",
  "guestlist.view",
  "guestlist.create",
  "guestlist.update",
  "guestlist.archive",
  "guestlist.restore",
  "guestlist.reorder",
  "guestlist.custom_fields.view",
  "guestlist.custom_fields.manage",
  "item.view",
  "item.create",
  "item.update",
  "item.archive",
  "item.restore",
  "item.reorder",
] as const;
