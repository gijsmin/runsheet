export const roles = {
  list: {
    title: "Roles & permissions",
    subtitle:
      "Review built-in roles, create custom roles, and manage who has access.",
    create: "Create role",
    breadcrumbWorkspace: "Workspace",
    breadcrumbCurrent: "Roles & permissions",
    searchLabel: "Search roles",
    searchPlaceholder: "Search by name or description...",
    retry: "Retry",
    loading: "Loading roles...",
    errorTitle: "We couldn't load roles.",
    errorDescription: "Refresh and try again.",
    noResultsTitle: "No roles match these filters",
    noResultsDescription: "Clear filters to see every active role.",
    customEmptyTitle: "No custom roles yet",
    customEmptyDescription:
      "Create a custom role when built-in access does not fit your team.",
    customEmptyAction: "Create custom role",
    systemSection: "System",
    customSection: "Custom",
    count: "{count} roles",
    showingCount: "Showing {shown} of {total} roles",
  },
  tabs: {
    workspace: "Workspace roles",
    event: "Event roles",
    overview: "Overview",
    permissions: "Permissions",
    assignedUsers: "Assigned users",
  },
  filters: {
    sort: "Sort",
    sortName: "Name",
    sortAssignedUsers: "Assigned users",
    sortLastUpdated: "Last updated",
    type: "Type",
    all: "All",
    system: "System",
    custom: "Custom",
    mobile: "Filters",
    clear: "Clear",
  },
  table: {
    role: "Role",
    type: "Type",
    assignedUsers: "Assigned users",
    permissions: "Permissions",
    updated: "Updated",
    noDescription: "No description",
    permissionCount: "{enabled} of {total}",
    assignedCount: "{count}",
  },
  type: {
    system: "System",
    custom: "Custom",
  },
  scope: {
    workspace: "Workspace",
    event: "Event",
  },
  drawer: {
    close: "Close role details",
    back: "Back to roles",
    actions: "Actions",
    duplicate: "Duplicate role",
    delete: "Delete role",
    restore: "Restore role",
    builtIn: "Built-in role",
    updated: "Updated {date}",
    assignedUsers: "{count} assigned users",
    permissions: "{enabled} of {total} permissions",
    systemAlertTitle: "System role",
    systemAlertBody:
      "Built-in permissions cannot be edited. Duplicate this role to customize access.",
  },
  overview: {
    title: "Overview",
    nameLabel: "Role name",
    namePlaceholder: "Registration lead",
    descriptionLabel: "Description",
    descriptionPlaceholder: "Describe what this role can do.",
    save: "Save changes",
    saving: "Saving...",
    saved: "Role updated.",
    discard: "Discard",
    pendingRegion: "Unsaved role overview changes",
    pendingChanges: "Unsaved changes",
    details: "Details",
    type: "Type",
    scope: "Scope",
    permissions: "Permissions",
    assignedUsers: "Assigned users",
    lastUpdated: "Last updated",
    status: "Status",
    statusSystem: "Built-in role. It cannot be edited or deleted.",
    statusCustom: "Custom role",
    statusDeleted: "Soft-deleted on {date}",
    readOnlySystem: "System roles are read-only.",
    noPermission: "You do not have permission to edit this role.",
  },
  permissions: {
    title: "Permissions",
    searchLabel: "Search permissions",
    searchPlaceholder: "Search permissions...",
    all: "All",
    enabled: "Enabled",
    disabled: "Disabled",
    expandAll: "Expand all",
    collapseAll: "Collapse all",
    categoryCount: "{enabled} of {total} enabled",
    summary: "{enabled} of {total} permissions enabled",
    toggleCategory: "Toggle {category} permissions",
    togglePermissionEnabled: "{permissionName} enabled",
    togglePermissionDisabled: "{permissionName} disabled",
    pendingRegion: "Unsaved permission changes",
    pendingChanges: "{count} pending changes",
    discard: "Discard",
    save: "Save permissions",
    saving: "Saving...",
    saved: "Permissions updated.",
    empty: "No permissions match these filters.",
    systemReadOnly: "System role permissions cannot be edited.",
    category: {
      workspace: "Workspace",
      members: "Members",
      roles: "Roles",
      events: "Events",
      guestlists: "Guestlists",
      items: "Items",
      attendees: "Attendees",
      orders: "Orders",
      activity: "Activity",
    },
    catalog: {
      workspace: {
        view: {
          label: "View workspace",
          description: "See workspace profile and basic configuration.",
        },
        update: {
          label: "Update workspace",
          description: "Change workspace name, timezone, and defaults.",
        },
        manageSettings: {
          label: "Manage workspace settings",
          description: "Configure workspace-level preferences and controls.",
        },
        members: {
          view: {
            label: "View members",
            description: "See workspace members and pending invitations.",
          },
          invite: {
            label: "Invite members",
            description: "Send workspace invitations to new teammates.",
          },
          update: {
            label: "Update members",
            description: "Change member roles and access details.",
          },
          remove: {
            label: "Remove members",
            description: "Remove members from this workspace.",
          },
        },
        roles: {
          view: {
            label: "View roles",
            description: "See workspace and event roles.",
          },
          create: {
            label: "Create roles",
            description: "Create custom workspace or event roles.",
          },
          update: {
            label: "Update roles",
            description: "Edit custom role names and descriptions.",
          },
          delete: {
            label: "Delete roles",
            description: "Soft-delete custom roles that are no longer used.",
          },
          restore: {
            label: "Restore roles",
            description: "Restore soft-deleted custom roles.",
          },
          permissionsUpdate: {
            label: "Update role permissions",
            description: "Change the permission set on custom roles.",
          },
        },
        permissions: {
          view: {
            label: "View permission catalog",
            description: "See available permissions and their descriptions.",
          },
        },
      },
      event: {
        create: {
          label: "Create events",
          description: "Create new events in the workspace.",
        },
        view: {
          label: "View events",
          description: "See event details, dates, and operational context.",
        },
        update: {
          label: "Update events",
          description: "Edit event details and scheduling.",
        },
        archive: {
          label: "Archive events",
          description: "Archive events that should leave active workflows.",
        },
        restore: {
          label: "Restore events",
          description: "Restore archived or soft-deleted events.",
        },
        delete: {
          label: "Delete events",
          description: "Soft-delete events from the workspace.",
        },
        settings: {
          manage: {
            label: "Manage event settings",
            description: "Configure event-level settings and controls.",
          },
        },
        members: {
          manage: {
            label: "Manage event members",
            description: "Grant or update event-specific access.",
          },
        },
        templates: {
          manage: {
            label: "Manage templates",
            description: "Create, edit, archive, and restore event templates.",
          },
        },
        activity: {
          view: {
            label: "View event activity",
            description: "See activity history for assigned events.",
          },
        },
      },
      item: {
        assign: {
          label: "Assign items",
          description:
            "Assign and remove items for attendees before they are issued.",
        },
        approve: {
          label: "Approve assigned items",
          description:
            "Approve, decline, revoke, and restore attendees' assigned items.",
        },
      },
      attendee: {
        view: {
          label: "View attendees",
          description: "See attendees and their details for assigned events.",
        },
        create: {
          label: "Create attendees",
          description: "Add new attendees to a guestlist.",
        },
        update: {
          label: "Update attendees",
          description: "Edit attendee details and custom field values.",
        },
        delete: {
          label: "Delete attendees",
          description: "Soft-delete attendees from a guestlist.",
        },
        restore: {
          label: "Restore attendees",
          description: "Restore soft-deleted attendees.",
        },
        approve: {
          label: "Approve attendees",
          description: "Approve attendees that are pending review.",
        },
        decline: {
          label: "Decline attendees",
          description: "Decline attendees that are pending review.",
        },
        changeGuestlist: {
          label: "Change attendee guestlist",
          description: "Move attendees between guestlists.",
        },
        remarks: {
          view: {
            label: "View attendee remarks",
            description: "See internal remarks on attendees.",
          },
          manage: {
            label: "Manage attendee remarks",
            description: "Add, edit, and remove internal remarks on attendees.",
          },
        },
        related: {
          view: {
            label: "View related attendees",
            description: "See attendees linked to an attendee.",
          },
          manage: {
            label: "Manage related attendees",
            description: "Add and remove links between attendees.",
          },
        },
        activity: {
          view: {
            label: "View attendee activity",
            description: "See activity history for attendees.",
          },
        },
      },
      activity: {
        view: {
          label: "View workspace activity",
          description: "See workspace-level activity history.",
        },
      },
    },
  },
  assignedUsers: {
    title: "Assigned users ({count})",
    assign: "Assign user",
    workspacePill: "Workspace",
    eventPill: "Event",
    pendingInvite: "Pending invite",
    pendingInvitations: "Pending invitations",
    loadMore: "Load more",
    empty: "No users are assigned to this role.",
    emptyDescription: "Members assigned to this role will appear here.",
    errorTitle: "We couldn't load assigned users.",
    assignedWorkspaceRole: "Workspace role assigned.",
    assignedEventRole: "Event role assigned.",
    eventDateUnavailable: "Date pending",
    assignDialog: {
      title: "Assign user",
      description: "Choose who should receive this role.",
      memberLabel: "Member",
      memberPlaceholder: "Select a member",
      eventLabel: "Event",
      eventPlaceholder: "Select an event",
      submit: "Assign role",
      submitting: "Assigning...",
      noMembers: "No eligible members found.",
    },
  },
  create: {
    title: "Create role",
    description: "Create a custom role for this workspace.",
    scopeLabel: "Scope",
    nameLabel: "Role name",
    namePlaceholder: "Registration lead",
    descriptionLabel: "Description",
    descriptionPlaceholder: "Describe what this role can do.",
    submit: "Create role",
    submitting: "Creating...",
    discard: "Discard",
    unsavedTitle: "Discard role?",
    unsavedDescription: "Unsaved role changes will be lost.",
    created: "Role created.",
    scopeLocked: "Scope is locked after creation.",
  },
  duplicate: {
    title: "Duplicate role",
    description: "Create a custom role from this role's settings.",
    deletedTitle: "Restore this role first",
    deletedDescription:
      "Deleted roles cannot be duplicated. Restore the role, then duplicate it.",
  },
  delete: {
    title: "Delete role?",
    description: "This soft-deletes the custom role. It can be restored later.",
    confirm: "Delete role",
    success: "Role deleted.",
    rejectionTitle: "Role is still assigned",
    rejectionDescription:
      "Remove current assignments before deleting this role.",
    openAssignedUsers: "Open assigned users",
    assignedMembers: "{count} active members",
    pendingInvitations: "{count} pending invites",
    eventMemberships: "{count} event memberships",
  },
  restore: {
    title: "Restore role?",
    description: "This makes the custom role available again.",
    confirm: "Restore role",
    success: "Role restored.",
  },
  errors: {
    roleNameTaken: "A role with this name already exists.",
    roleNameInvalid: "Use 1 to 60 characters for the role name.",
    roleDescriptionTooLong: "Use 500 characters or fewer.",
    rolePermissionKeyUnknown: "One or more permissions are no longer valid.",
    rolePermissionKeyDuplicate:
      "The permission set contains a duplicate permission.",
    rolePermissionKeyWrongScope:
      "One or more permissions do not apply to this role scope.",
    permissionsEmptyWithAssignments:
      "Remove assigned users before saving an empty permission set.",
    roleInUse: "Remove assigned users before deleting this role.",
    roleNameConflictOnRestore:
      "A current role already uses this name. Rename that role before restoring.",
    roleIsSystem: "System roles cannot be changed.",
    permissionDenied: "You don't have permission to do that.",
    unknown: "Something went wrong. Please try again.",
  },
} as const;
