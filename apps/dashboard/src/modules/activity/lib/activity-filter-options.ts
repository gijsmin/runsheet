type ActivityTypeFilterOption = {
  id: string;
  label: string;
  types: string[];
};

export const ACTIVITY_TYPE_FILTERS: ActivityTypeFilterOption[] = [
  {
    id: "member_changes",
    label: "Member changes",
    types: [
      "workspace.member_invited",
      "workspace.invitation_revoked",
      "workspace.member_joined",
      "workspace.member_role_changed",
      "workspace.member_removed",
      "workspace.member_left",
      "workspace.ownership_transferred",
      "event.membership_granted",
      "event.membership_revoked",
    ],
  },
  {
    id: "role_changes",
    label: "Role changes",
    types: [
      "role.created",
      "role.updated",
      "role.permissions_changed",
      "role.deleted",
      "role.restored",
    ],
  },
  {
    id: "events",
    label: "Events",
    types: [
      "event.created",
      "event.updated",
      "event.archived",
      "event.restored",
      "event.deleted",
      "event.date_created",
      "event.date_updated",
      "event.date_removed",
      "event.image_added",
      "event.image_changed",
      "event.image_removed",
    ],
  },
  {
    id: "files",
    label: "Files",
    types: [
      "file.uploaded",
      "file.linked",
      "file.replaced",
      "file.unlinked",
      "file.deleted",
    ],
  },
  {
    id: "workspace",
    label: "Workspace",
    types: ["workspace.created", "workspace.updated"],
  },
  {
    id: "partners",
    label: "Partners",
    types: [
      "partner.created",
      "partner.updated",
      "partner.archived",
      "partner.restored",
      "partner_contact.created",
      "partner_contact.updated",
      "partner_contact.archived",
    ],
  },
];

export const WORKSPACE_ACTIVITY_DATE_PRESETS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last7", label: "Last 7 days" },
  { id: "last30", label: "Last 30 days" },
  { id: "last90", label: "Last 90 days" },
] as const;

export type WorkspaceActivityDatePresetId =
  (typeof WORKSPACE_ACTIVITY_DATE_PRESETS)[number]["id"];
