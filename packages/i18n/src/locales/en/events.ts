export const events = {
  status: {
    draft: "Draft",
    upcoming: "Upcoming",
    active: "Active",
    past: "Past",
    archived: "Archived",
  },
  index: {
    title: "Events",
    subtitle: "Manage your events, attendees, and event details.",
    searchLabel: "Search events",
    searchPlaceholder: "Search events...",
    summary: "Showing {shown} of {total} events",
    tabs: {
      label: "Event views",
      all: "All",
      draft: "Draft",
      upcoming: "Upcoming",
      active: "Active",
      past: "Past",
      archived: "Archived",
    },
    actions: {
      new: "New",
      create: "Create event",
      clearSearch: "Clear search",
      resetFilters: "Reset filters",
      loadMore: "Load more events",
    },
    table: {
      event: "Event",
      date: "Date",
      location: "Location",
      status: "Status",
      attendees: "Attendees",
      updated: "Updated",
      eventImage: "{name} event image placeholder",
      noDescription: "Event details coming soon",
      singleDay: "Single-day event",
      multiDay: "Multi-day event",
      draftDescription: "Draft",
      noLocation: "No location",
      noDates: "No dates",
      noDatesHint: "Schedule pending",
      endsAt: "Ends {value}",
      unknown: "Unknown",
    },
    updated: {
      justNow: "Just now",
      minutesAgo: "{count} min ago",
      hoursAgo: "{count} h ago",
      yesterday: "Yesterday",
      daysAgo: "{count} days ago",
    },
    empty: {
      title: "No events yet",
      description:
        "Create your first event when event setup is enabled. For now, this workspace is ready for the next event surface.",
    },
    noResults: {
      title: "No events found",
      description: "Try adjusting your search or status filter.",
    },
    error: {
      title: "We couldn't load events.",
      description: "Refresh and try again.",
    },
  },
  create: {
    title: "Create event",
    copyFromExisting: "Copy from existing",
    copyFromEvent: "Copy from event",
    copyFromEventComingSoon: "Copy from event — coming soon",
    submit: "Create event",
    trayAddLabel: "Add",
    status: {
      empty: "Empty",
      basics: "Filled basics",
      dates: "Missing guestlist",
      validation: "Date validation",
      ready: "Ready to create",
      items: "Ready to create",
    },
    readiness: {
      desktop: {
        empty:
          "Add an event name, one Show day, and one guestlist to create this event.",
        basics:
          "Add an event name, one Show day, and one guestlist to create this event.",
        dates: "Add at least one guestlist to create this event.",
        validation: "Fix the date issues above to create this event.",
        ready: "Ready to create. Items can be changed later.",
        items: "Ready to create. Items can be changed later.",
      },
      mobile: {
        empty: "Add a name, Show day, and guestlist",
        basics: "Add at least one Show day",
        dates: "Add at least one guestlist",
        validation: "Fix the date issues",
        ready: "Ready to create",
        items: "Ready to create",
      },
    },
    errors: {
      unableToCreate: "Unable to create event.",
    },
    basics: {
      title: "Event basics",
      helper: "The minimum to recognise the event across Runsheet.",
      optional: "Optional",
      name: {
        label: "Event name",
        help: "Shown in lists, briefings, and attendee-facing pages.",
        placeholder: "e.g. Product Launch Night",
      },
      description: {
        label: "Internal description",
        help: "Visible to your workspace only. Not shown to attendees.",
        placeholder:
          "A short note for your team — themes, key contacts, what makes this one different.",
      },
      location: {
        label: "Location",
        help: "Used for attendee information and timezone suggestions.",
        placeholder: "Venue, address, or city",
      },
      timezone: {
        label: "Timezone",
        help: "All event dates use this timezone unless changed later.",
      },
    },
    dates: {
      title: "Dates",
      required: "Required",
      helper:
        "At least one Show day is needed before the event can be created.",
      empty: {
        title: "Add at least one Show day.",
        hint: "Load-in, load-out, rehearsals and travel can be added too.",
      },
    },
    guestlists: {
      title: "Guestlists",
      required: "Required",
      helper:
        "At least one guestlist is needed before the event can be created.",
      empty: {
        title: "Add at least one guestlist.",
        hint: "Use guestlists to group attendees by audience, team, or access level.",
      },
      presets: {
        guests: "Guests",
        crew: "Crew",
        artists: "Artists",
        press: "Press",
        customList: "Custom list",
      },
      row: {
        nameAriaLabel: "Guestlist name",
        descriptionAriaLabel: "Guestlist description",
        descriptionPlaceholder: "Describe this list (optional)",
        colorAriaLabel: "Pick guestlist color",
        duplicateAriaLabel: "Duplicate guestlist",
        removeAriaLabel: "Remove guestlist",
      },
    },
    items: {
      title: "Items",
      optional: "Optional",
      helper:
        "Tickets, wristbands, vouchers, passes, and other check-in entitlements.",
      empty: {
        title:
          "Add items if attendees need tickets, wristbands, vouchers, or passes.",
        hint: "Items are optional and can be added later.",
      },
      presets: {
        ticket: "Ticket",
        crewWristband: "Crew wristband",
        mealVoucher: "Meal voucher",
        parkingPass: "Parking pass",
        customItem: "Custom item",
      },
      row: {
        nameAriaLabel: "Item name",
        iconAriaLabel: "Customize item icon",
        categoryAriaLabel: "Item category",
        guestlistsAriaLabel: "Guestlist targeting",
        duplicateAriaLabel: "Duplicate item",
        removeAriaLabel: "Remove item",
      },
      category: {
        access: "Access",
        voucher: "Voucher",
        logistics: "Logistics",
        equipment: "Equipment",
        merch: "Merch",
        other: "Other",
      },
      appliesTo: {
        specificDates: "Specific dates…",
        notDateSpecific: "Not date-specific",
        pickDates: "Pick dates…",
        addDateFirst: "Add a date first.",
      },
      guestlists: {
        allGuestlists: "All guestlists",
        addGuestlistFirst: "Add a guestlist first.",
      },
    },
  },
  dates: {
    quickAdd: {
      showDay: "Show day",
      loadIn: "Load-in",
      loadOut: "Load-out",
      rehearsal: "Rehearsal",
      other: "Other",
    },
    showDayLabel: "Show day",
    row: {
      nameAriaLabel: "Date name",
      namePlaceholder: "Untitled",
      pickRange: "Pick dates",
      rangeAriaLabel: "Event dates",
      startTime: "Start time",
      endTime: "End time",
      duplicateAriaLabel: "Duplicate date",
      removeAriaLabel: "Remove date",
    },
    validation: {
      missingStart: "Add a start date and time.",
      missingEnd: "Add an end date and time.",
      endBeforeStart: "End must be after start.",
      overlaps: "Overlaps with “{name}”",
    },
    banner: {
      error: "Fix the highlighted date issues below.",
      warning: "Some dates overlap. Review them before they’re saved.",
      networkError:
        "We couldn’t save your dates. Check your connection and try again.",
    },
  },
  placeholder: {
    eyebrow: "Coming soon",
    createTitle: "Event creation is not ready yet",
    createDescription:
      "This route is reserved for creating events, but the create/edit workflow is outside this milestone.",
    detailTitle: "Event details are coming soon",
    detailDescription:
      "The event list can open this route, and the detailed schedule and operations workspace will land in a later task.",
    backToEvents: "Back to events",
  },
  shell: {
    archived: {
      title: "This event is archived",
      body: "Archived events are read-only. Restore the event to make changes.",
    },
    overview: {
      title: "Overview",
      description: "The overview for {name} will appear here in a later task.",
    },
    nav: {
      label: "Event sections",
      loading: "Loading event navigation",
      backToEvents: "Back to events",
      overview: "Overview",
      attendees: "Attendees",
      allAttendees: "All attendees",
      guestlists: "Guestlists",
      items: "Items",
      templates: "Templates",
      briefings: "Briefings",
      checkIn: "Check-in",
      reports: "Reports",
      members: "Members",
      activity: "Activity",
      settings: "Settings",
      settingsGeneral: "General",
      settingsMemberships: "Members",
      group: {
        resources: "Resources",
        operations: "Operations",
        manage: "Manage",
      },
    },
    switcher: {
      label: "Switch event",
      viewAll: "View all events",
    },
    placeholder: {
      eyebrow: "Coming soon",
      guestlists: {
        title: "Guestlists are coming soon",
        description:
          "Manage guestlists for this event here once the guestlist workspace ships.",
      },
      attendees: {
        title: "Attendees are coming soon",
        description:
          "Review and manage attendees for this event here in a later task.",
      },
      items: {
        title: "Items are coming soon",
        description:
          "Configure tickets and items for this event here in a later task.",
      },
      orders: {
        title: "Orders are coming soon",
        description: "Track orders for this event here in a later task.",
      },
      templates: {
        title: "Templates are coming soon",
        description:
          "Manage messaging and document templates for this event here in a later task.",
      },
      briefings: {
        title: "Briefings are coming soon",
        description:
          "Prepare staff briefings for this event here in a later task.",
      },
      checkIn: {
        title: "Check-in is coming soon",
        description:
          "Run on-site check-in for this event here in a later task.",
      },
      reports: {
        title: "Reports are coming soon",
        description:
          "Review reporting and analytics for this event here in a later task.",
      },
      activity: {
        title: "Activity is coming soon",
        description:
          "Review the activity log for this event here in a later task.",
      },
    },
  },
  settings: {
    general: {
      title: "General",
      subtitle: "Edit the details for {name}.",
      saved: "Saved",
      identity: {
        title: "Event details",
        name: {
          label: "Name",
          helper: "The display name for this event.",
        },
        image: {
          label: "Image",
          helper: "Used across the dashboard and attendee-facing surfaces.",
          changeLabel: "Change event image",
          remove: "Remove image",
          removeConfirm: {
            title: "Remove event image?",
            body: "The event image will be removed. You can upload a new one anytime.",
          },
        },
        slug: {
          label: "URL slug",
          helper: "Used in this event's dashboard URL.",
          host: "/events/",
          changed: "Event URL updated",
          confirmDialog: {
            title: "Change this event's URL?",
            body: "Changing the slug changes this event's future URLs. Old URLs are not redirected and will stop working.",
            currentUrl: "Current",
            newUrl: "New",
            confirm: "Change URL",
            cancel: "Cancel",
          },
        },
        timezone: {
          label: "Timezone",
          helper: "Used to interpret this event's dates.",
          placeholder: "Select a timezone",
          empty: "No timezones found",
        },
        description: {
          label: "Internal description",
          helper: "Visible to your workspace only. Not shown to attendees.",
          placeholder: "Add internal notes about this event",
        },
        location: {
          label: "Location",
          helper:
            "Used for attendee information and timezone suggestions. Free text.",
          placeholder: "City, venue, or address",
        },
      },
      status: {
        archivedNotice:
          "This event is archived and read-only. Restore it to edit details.",
      },
      dangerZone: {
        title: "Danger zone",
        archive: {
          label: "Archive event",
          helper:
            "Make this event read-only while keeping historical data available.",
          button: "Archive",
          dialog: {
            title: "Archive this event?",
            body: "{name} will become read-only. You can restore it later.",
            confirm: "Archive event",
            submitting: "Archiving...",
          },
        },
        restore: {
          label: "Restore event",
          helper: "Move this archived event back to active event workflows.",
          button: "Restore",
          dialog: {
            title: "Restore this event?",
            body: "{name} will become active again and can be edited.",
            confirm: "Restore event",
            submitting: "Restoring...",
          },
        },
        delete: {
          label: "Delete event",
          helper:
            "Hide this event from normal lists while preserving its records.",
          button: "Delete",
          dialog: {
            title: "Delete this event?",
            body: "{name} will be hidden from normal event lists. Its records stay preserved.",
            confirm: "Delete event",
            submitting: "Deleting...",
          },
        },
      },
      dates: {
        title: "Event dates",
        helper: "Add the days this event runs. Dates cannot overlap.",
        empty: "No dates yet. Add at least one to activate this event.",
      },
      errors: {
        nameInvalid: "Enter a valid event name.",
        slugInvalid: "Enter a valid URL slug.",
        slugReserved: "That URL slug is reserved.",
        slugTaken: "That URL slug is already in use.",
        timezoneInvalid: "Select a valid timezone.",
        descriptionInvalid: "Description is too long (max 2000 characters).",
        locationInvalid: "Location is too long (max 255 characters).",
        dateOverlap: "This date overlaps another event date.",
        dateEndsBeforeStart: "The end time must be after the start time.",
        lastDate: "An active event must keep at least one date.",
        dateInvalid: "Enter valid start and end times.",
        imageUploadFailed: "We couldn't upload that image. Try again.",
        unknown: "Something went wrong. Try again.",
      },
    },
    memberships: {
      title: "Members",
      subtitle:
        "Manage who has explicit access to this event and which event role they have.",
      cardTitle: "Event members",
      cardDescription: "These people have explicit roles for this event.",
      memberCount: "{count} members",
      implicitAccessNote:
        "Workspace owners and admins may already have access through their workspace role.",
      addMember: "Add member",
      memberColumn: "Member",
      roleColumn: "Role",
      actionsLabel: "Member actions",
      grantedBySystem: "System",
      grantedBy: "Granted by {name}",
      loadingOptions: "Loading members...",
      menu: {
        changeRole: "Change role",
        revokeAccess: "Revoke access",
      },
      readOnly: {
        title: "View only.",
        permissionDescription:
          "You can view event members, but you do not have permission to manage access.",
        archivedDescription:
          "This event is archived, so event member access cannot be changed.",
      },
      addDialog: {
        title: "Add event member",
        description: "Grant an existing workspace member access to this event.",
        memberLabel: "Workspace member",
        memberPlaceholder: "Search workspace members",
        memberEmpty: "No active workspace members found.",
        roleLabel: "Event role",
        rolePlaceholder: "Select an event role",
        submit: "Add member",
      },
      changeDialog: {
        title: "Change event role",
        description: "Update what this member can do in {name}.",
        roleLabel: "New event role",
        rolePlaceholder: "Select an event role",
        submit: "Change role",
      },
      revokeDialog: {
        title: "Revoke event access?",
        body: "{name} will lose explicit access to this event. This removes explicit event access only. Workspace-level access, if any, is unchanged.",
        submit: "Revoke access",
      },
      empty: {
        title: "No explicit event members",
        description:
          "Workspace owners and admins may already have access. Add members here when someone needs an event-specific role.",
      },
      granted: "Member added",
      revoked: "Access revoked",
      roleChanged: "Role updated",
      errors: {
        loadFailed: "We couldn't load this event's members.",
        partialFailure:
          "The previous role was removed but the new role couldn't be granted. Retry to finish.",
        retry: "Retry",
        retryLater: "Refresh the page or try again in a moment.",
        retryToFinish: "Retry to finish applying the new role.",
        correctAndRetry: "Check the selection and try again.",
        duplicate: "This member already has that role for this event.",
        inactiveMember: "Only active workspace members can be added.",
        archived: "Archived events are read-only.",
        invalidRole: "Choose an event role.",
        permissionDenied: "You do not have permission to manage event members.",
        network: "Check your connection and try again.",
        notFound: "This member, role, or event could not be found.",
        generic: "Something went wrong. Try again.",
      },
    },
  },
  checkIn: {
    title: "Check-in",
    loadingAttendee: "Loading attendee…",
    notAuthorized: {
      title: "Check-in isn't available",
      description:
        "You don't have permission to run check-in for this event. Ask an event admin for check-in access.",
    },
    search: {
      placeholder: "Search name, email, attendee ID…",
      clear: "Clear search",
      hint: "/",
    },
    dateSelector: {
      label: "Active check-in date",
    },
    progress: {
      checkedIn: "{checkedIn} / {total} checked in",
      issues: "{count} issues",
    },
    segment: {
      all: "All",
      notIn: "Not in",
      checkedIn: "Checked in",
      issues: "Issues",
    },
    showing: {
      label: "Showing",
      everyone: "Everyone",
      attending: "Attending {date}",
      notAttending: "Not attending {date}",
    },
    guestlist: {
      label: "Guestlist",
      all: "All guestlists",
    },
    queue: {
      sortRecent: "Recent",
      noMatches: "No matches",
      noMatchesBody: "Adjust filters or search a different term.",
    },
    row: {
      approved: "Approved",
      pending: "Pending",
      declined: "Declined",
      notCheckedIn: "Not checked in",
      checkedInAt: "In {time}",
      notAttending: "Not attending {date}",
      items: "{issued}/{assigned} items",
      remarks: "{count}",
    },
    summary: {
      notCheckedIn: "Not checked in",
      checkedIn: "Checked in {time}",
      pending: "Pending approval",
      declined: "Access revoked",
      issued: "{issued}/{assigned} issued",
      remarkOne: "{count} remark",
      remarks: "{count} remarks",
      related: "{count} related",
    },
    dateCard: {
      notIn: "Not in",
      none: "—",
    },
    alerts: {
      approvalPending: {
        title: "Approval pending",
        body: "This attendee still needs approval. You can issue approved items, but check-in requires approval first.",
      },
      declined: {
        title: "Access revoked",
        body: "This attendee's accreditation was declined. Do not issue items or check in.",
      },
      offDate: {
        title: "Not attending {date}",
        body: "This attendee is not assigned to the active check-in date. You can still check them in for this date.",
      },
      requiredItems: {
        title: "Items not yet issued",
        body: "{count} assigned can still be issued — now or at the door. Check-in is not blocked.",
      },
    },
    items: {
      title: "Items to issue",
      emptyForDate: "No items for {date}",
      empty: "Nothing to collect at the door.",
      issue: "Issue",
      issueCount: "Issue {count}",
      approveAndIssue: "Approve & issue",
      approveAndIssueCount: "Approve & issue {count}",
      issued: "Issued",
      issuedOf: "{issued} of {assigned} issued",
      pending: "Pending approval",
      approvalRequired: "Approval required before issuing.",
      revoked: "Revoked",
      noPermission: "No issue permission",
      locked: "Locked",
      undo: "Undo",
      issueAll: "Issue all available ({count})",
      approveAndIssueAll: "Approve & issue all available ({count})",
      addExtra: "Add extra item",
      otherDates: "{count} for other dates",
      scopeEventLevel: "Event-level",
      scopeActiveDate: "{date} only",
      decreaseQuantity: "Decrease quantity",
      increaseQuantity: "Increase quantity",
      assign: "Assign",
      assignItemLabel: "Select item to assign",
      itemNamePlaceholder: "Item name…",
      selectorEmpty: "No items to assign",
      cancelAssign: "Cancel",
    },
    action: {
      checkIn: "Check in",
      checkInForDate: "Check in for {date}",
      checkInAnyway: "Check in anyway",
      approveAndCheckIn: "Approve & check in",
      needsApproval: "Needs approval first",
      checkedInAt: "Checked in at {time}",
      undo: "Undo",
    },
    remarks: {
      title: "Remarks",
      add: "Add remark",
      placeholder: "Add a remark for the team…",
      empty: "No remarks for this attendee.",
      viewAll: "View all remarks",
      save: "Add remark",
      cancel: "Cancel",
      hint: "⌘↵ to save",
    },
    related: {
      title: "Related attendees",
      notIn: "Not in",
      off: "Not attending",
    },
    info: {
      title: "Attendee info",
      email: "Email",
      company: "Company",
      guestlist: "Guestlist",
      dates: "Dates",
      showMore: "Show more",
      showLess: "Show less",
      openDetail: "Open attendee detail",
      more: "More options",
    },
    recentActivity: {
      title: "Recent activity",
      empty: "Nothing yet today.",
      checkedIn: "{name} checked in",
      undone: "{name} check-in undone",
      issued: "{name} · item issued",
      undoIssue: "{name} · item returned",
      remark: "{name} · remark added",
    },
    empty: {
      title: "Select an attendee",
      body: "Search or scan an attendee from the queue to start check-in.",
      searchHint: "search",
      openHint: "open",
      notInList:
        "Not in the current list — clear filters to see this attendee.",
    },
    mobile: {
      title: "Check-in",
      back: "Back to queue",
    },
    toast: {
      checkedIn: "Checked in",
      undone: "Check-in undone",
      approvedCheckInFailed:
        "Approved, but check-in failed — retry the check-in.",
    },
  },
} as const;
