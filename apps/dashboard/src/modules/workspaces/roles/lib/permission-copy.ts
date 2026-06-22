import type { TranslationKey } from "@runsheet/i18n";

type PermissionCopyKeys = {
  label: TranslationKey;
  description: TranslationKey;
};

export const PERMISSION_COPY_KEYS = {
  "workspace.view": {
    label: "roles.permissions.catalog.workspace.view.label",
    description: "roles.permissions.catalog.workspace.view.description",
  },
  "workspace.update": {
    label: "roles.permissions.catalog.workspace.update.label",
    description: "roles.permissions.catalog.workspace.update.description",
  },
  "workspace.manage_settings": {
    label: "roles.permissions.catalog.workspace.manageSettings.label",
    description:
      "roles.permissions.catalog.workspace.manageSettings.description",
  },
  "workspace.members.view": {
    label: "roles.permissions.catalog.workspace.members.view.label",
    description: "roles.permissions.catalog.workspace.members.view.description",
  },
  "workspace.members.invite": {
    label: "roles.permissions.catalog.workspace.members.invite.label",
    description:
      "roles.permissions.catalog.workspace.members.invite.description",
  },
  "workspace.members.update": {
    label: "roles.permissions.catalog.workspace.members.update.label",
    description:
      "roles.permissions.catalog.workspace.members.update.description",
  },
  "workspace.members.remove": {
    label: "roles.permissions.catalog.workspace.members.remove.label",
    description:
      "roles.permissions.catalog.workspace.members.remove.description",
  },
  "workspace.roles.view": {
    label: "roles.permissions.catalog.workspace.roles.view.label",
    description: "roles.permissions.catalog.workspace.roles.view.description",
  },
  "workspace.roles.create": {
    label: "roles.permissions.catalog.workspace.roles.create.label",
    description: "roles.permissions.catalog.workspace.roles.create.description",
  },
  "workspace.roles.update": {
    label: "roles.permissions.catalog.workspace.roles.update.label",
    description: "roles.permissions.catalog.workspace.roles.update.description",
  },
  "workspace.roles.delete": {
    label: "roles.permissions.catalog.workspace.roles.delete.label",
    description: "roles.permissions.catalog.workspace.roles.delete.description",
  },
  "workspace.roles.restore": {
    label: "roles.permissions.catalog.workspace.roles.restore.label",
    description:
      "roles.permissions.catalog.workspace.roles.restore.description",
  },
  "workspace.roles.permissions.update": {
    label: "roles.permissions.catalog.workspace.roles.permissionsUpdate.label",
    description:
      "roles.permissions.catalog.workspace.roles.permissionsUpdate.description",
  },
  "workspace.permissions.view": {
    label: "roles.permissions.catalog.workspace.permissions.view.label",
    description:
      "roles.permissions.catalog.workspace.permissions.view.description",
  },
  "event.create": {
    label: "roles.permissions.catalog.event.create.label",
    description: "roles.permissions.catalog.event.create.description",
  },
  "event.view": {
    label: "roles.permissions.catalog.event.view.label",
    description: "roles.permissions.catalog.event.view.description",
  },
  "event.update": {
    label: "roles.permissions.catalog.event.update.label",
    description: "roles.permissions.catalog.event.update.description",
  },
  "event.archive": {
    label: "roles.permissions.catalog.event.archive.label",
    description: "roles.permissions.catalog.event.archive.description",
  },
  "event.restore": {
    label: "roles.permissions.catalog.event.restore.label",
    description: "roles.permissions.catalog.event.restore.description",
  },
  "event.delete": {
    label: "roles.permissions.catalog.event.delete.label",
    description: "roles.permissions.catalog.event.delete.description",
  },
  "event.settings.manage": {
    label: "roles.permissions.catalog.event.settings.manage.label",
    description: "roles.permissions.catalog.event.settings.manage.description",
  },
  "event.members.manage": {
    label: "roles.permissions.catalog.event.members.manage.label",
    description: "roles.permissions.catalog.event.members.manage.description",
  },
  "event.templates.manage": {
    label: "roles.permissions.catalog.event.templates.manage.label",
    description: "roles.permissions.catalog.event.templates.manage.description",
  },
  "item.assign": {
    label: "roles.permissions.catalog.item.assign.label",
    description: "roles.permissions.catalog.item.assign.description",
  },
  "item.approve": {
    label: "roles.permissions.catalog.item.approve.label",
    description: "roles.permissions.catalog.item.approve.description",
  },
  "attendee.view": {
    label: "roles.permissions.catalog.attendee.view.label",
    description: "roles.permissions.catalog.attendee.view.description",
  },
  "attendee.create": {
    label: "roles.permissions.catalog.attendee.create.label",
    description: "roles.permissions.catalog.attendee.create.description",
  },
  "attendee.update": {
    label: "roles.permissions.catalog.attendee.update.label",
    description: "roles.permissions.catalog.attendee.update.description",
  },
  "attendee.delete": {
    label: "roles.permissions.catalog.attendee.delete.label",
    description: "roles.permissions.catalog.attendee.delete.description",
  },
  "attendee.restore": {
    label: "roles.permissions.catalog.attendee.restore.label",
    description: "roles.permissions.catalog.attendee.restore.description",
  },
  "attendee.approve": {
    label: "roles.permissions.catalog.attendee.approve.label",
    description: "roles.permissions.catalog.attendee.approve.description",
  },
  "attendee.decline": {
    label: "roles.permissions.catalog.attendee.decline.label",
    description: "roles.permissions.catalog.attendee.decline.description",
  },
  "attendee.change_guestlist": {
    label: "roles.permissions.catalog.attendee.changeGuestlist.label",
    description:
      "roles.permissions.catalog.attendee.changeGuestlist.description",
  },
  "attendee.remarks.view": {
    label: "roles.permissions.catalog.attendee.remarks.view.label",
    description: "roles.permissions.catalog.attendee.remarks.view.description",
  },
  "attendee.remarks.manage": {
    label: "roles.permissions.catalog.attendee.remarks.manage.label",
    description:
      "roles.permissions.catalog.attendee.remarks.manage.description",
  },
  "attendee.related.view": {
    label: "roles.permissions.catalog.attendee.related.view.label",
    description: "roles.permissions.catalog.attendee.related.view.description",
  },
  "attendee.related.manage": {
    label: "roles.permissions.catalog.attendee.related.manage.label",
    description:
      "roles.permissions.catalog.attendee.related.manage.description",
  },
  "attendee.activity.view": {
    label: "roles.permissions.catalog.attendee.activity.view.label",
    description: "roles.permissions.catalog.attendee.activity.view.description",
  },
  "activity.view": {
    label: "roles.permissions.catalog.activity.view.label",
    description: "roles.permissions.catalog.activity.view.description",
  },
  "event.activity.view": {
    label: "roles.permissions.catalog.event.activity.view.label",
    description: "roles.permissions.catalog.event.activity.view.description",
  },
} as const satisfies Record<string, PermissionCopyKeys>;

type KnownPermissionKey = keyof typeof PERMISSION_COPY_KEYS;

export const getPermissionCopy = (
  key: string,
): PermissionCopyKeys | undefined => {
  if (key in PERMISSION_COPY_KEYS) {
    return PERMISSION_COPY_KEYS[key as KnownPermissionKey];
  }
  return undefined;
};
