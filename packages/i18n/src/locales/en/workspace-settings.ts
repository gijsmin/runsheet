export const workspaceSettings = {
  title: "Workspace",
  subtitle: "Manage the identity and regional preferences for {name}.",
  identity: {
    title: "Identity",
    subtitle: "Manage how this workspace appears across Runsheet.",
    saved: "Saved",
    name: {
      label: "Workspace name",
      helper: "Displayed to team members and on attendee-facing pages.",
    },
    slug: {
      label: "Workspace URL",
      helper: "Used for member sign-in and public event links.",
      host: "app.runsheet.events/",
      hostSr: "Workspace URL starts with app.runsheet.events slash.",
      changed: "Workspace URL updated.",
      confirmDialog: {
        title: "Change workspace URL?",
        body: "This changes the workspace route used by team members and public event links.",
        currentUrl: "Current",
        newUrl: "New",
        invitationLinksUnaffected:
          "Invitation links sent before this change are not affected.",
        confirm: "Change URL",
        cancel: "Cancel",
      },
    },
    logo: {
      label: "Workspace logo",
      helper: "Shown in the sidebar, attendee badges, and shared event pages.",
      changeLabel: "Change workspace logo",
      actions: {
        attach: "Attach",
        replace: "Replace",
        remove: "Remove",
      },
      removeConfirmDialog: {
        title: "Remove workspace logo?",
        body: "The workspace will fall back to its initials until a new logo is uploaded.",
      },
    },
  },
  timeRegion: {
    title: "Time & region",
    subtitle:
      "Set workspace defaults used by future date, time, and regional workflows.",
    saved: "Saved",
    defaultTimezone: {
      label: "Default timezone",
      fallback: "Uses browser default",
      helper:
        "Used as the workspace default for future event creation. Existing events keep their own timezone.",
      empty: "No timezone found.",
      preview: "{time} in {timezone}",
    },
    defaultLocale: {
      label: "Default locale",
      fallback: "Uses viewer locale",
      helper:
        "Used as the workspace default for future date and number formatting.",
      empty: "No locale found.",
      options: {
        enUS: "English (United States)",
        enGB: "English (United Kingdom)",
        nlNL: "Dutch (Netherlands)",
      },
    },
    startOfWeek: {
      label: "Start of week",
      fallback: "Uses locale default",
      helper: "Used as the workspace default for future calendar views.",
      options: {
        sunday: "Sunday",
        monday: "Monday",
      },
    },
    errors: {
      invalidTimezone: "Choose a supported IANA timezone.",
      invalidLocale: "Choose a supported locale.",
      invalidStartOfWeek: "Choose Sunday or Monday.",
    },
  },
  dangerZone: {
    title: "Danger zone",
    transfer: {
      label: "Transfer ownership",
      helper:
        "Choose a new Owner for this workspace and the role you will keep afterward.",
      loading: "Loading members and roles for ownership transfer.",
      memberLoadFailed: "We couldn't load members for ownership transfer.",
      roleLoadFailed: "We couldn't load roles for ownership transfer.",
      noEligibleTarget:
        "Add an active non-Owner member before transferring ownership.",
      button: "Transfer ownership",
      dialog: {
        title: "Transfer workspace ownership?",
        targetLabel: "New Owner",
        noEligibleTarget: "No eligible member can receive ownership right now.",
      },
    },
    leave: {
      label: "Leave workspace",
      helper:
        "Leave this workspace. You can only rejoin if another member invites you back.",
      checkingOwners: "Checking whether another Owner can keep the workspace.",
      ownerCheckFailed:
        "We couldn't verify whether another Owner can keep the workspace.",
      lastOwnerDisabled:
        "Transfer ownership or add another Owner before leaving this workspace.",
      button: "Leave workspace",
    },
    deactivate: {
      label: "Deactivate workspace",
      helper:
        "Deactivate this workspace for members. Events and workspace data stay preserved and an Owner can restore access later.",
      button: "Deactivate workspace",
      deactivating: "Deactivating...",
      success: "{workspaceName} was deactivated.",
      dialog: {
        title: "Deactivate workspace?",
        body: "Members will lose access to {workspaceName}. Events, members, invitations, and files stay preserved.",
        confirmLabel: "Type {workspaceName} to confirm.",
        helper:
          "This action keeps your session active and can be restored by an Owner.",
      },
      errors: {
        forbidden: "Only the workspace Owner can deactivate this workspace.",
        alreadyDeactivated: "This workspace is already deactivated.",
        invalidInput: "Check the confirmation and try again.",
        unavailable: "You can no longer deactivate this workspace.",
        generic: "We couldn't deactivate the workspace. Please try again.",
      },
    },
  },
  errors: {
    nameInvalid: "Enter a workspace name using 80 characters or fewer.",
    slugTaken: "This workspace URL is already taken.",
    slugInvalid: "Use lowercase letters, numbers, and hyphens only.",
    slugReserved: "This workspace URL is reserved.",
    logoUploadFailed: "We couldn't update the workspace logo.",
    loadFailed: "We couldn't load workspace settings.",
    unknown: "We couldn't update the workspace. Please try again.",
  },
} as const;
