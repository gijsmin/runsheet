export const attendees = {
  status: {
    pending: "Pending review",
    approved: "Approved",
    declined: "Declined",
    issued: "Issued",
    checkedIn: "Checked in",
  },
  accessLimited: {
    title: "You can't view attendees",
    description: "You need attendee access for this event.",
  },
  list: {
    title: "Attendees",
    tableLabel: "Attendees",
    searchPlaceholder: "Search name, email, ID...",
    errorTitle: "We couldn't load attendees.",
    errorDescription: "Something went wrong. Try again.",
    retry: "Retry",
    emptyTitle: "No attendees yet",
    emptyDescription: "Add the first attendee for this event.",
    noResultsTitle: "No matching attendees",
    noResultsDescription: "Try a different search or clear your filters.",
    resetFilters: "Clear filters",
    showingCount: "Showing {shown} of {total} attendees",
    openAttendee: "Open {displayId}, {name}",
    rowItemQuantity: "{count}x {name}",
    rowItemOverflow: "+{count}",
    groupToggle: "Toggle {label} group, {count} attendees",
  },
  filters: {
    searchLabel: "Search",
    filterButton: "Filter",
    statusLabel: "Status filter",
    statusShortLabel: "Status",
    allStatuses: "All",
    guestlistLabel: "Guestlist",
    allGuestlists: "All guestlists",
    sortLabel: "Sort",
    sortRecentlyAdded: "Recently added",
    groupLabel: "Group",
    groupStatus: "Status",
    displayLabel: "Display",
    displayComfortable: "Comfortable",
    noActiveFilters: "No active filters",
    matchSummaryNoFilters: "{matches} of {total} attendees",
    clearAll: "Clear",
    removeChip: "Remove {label}: {value}",
    mobile: "Filters",
  },
  table: {
    attendee: "Attendee",
  },
  actions: {
    newAttendee: "New attendee",
  },
  detail: {
    actionsMenu: "Attendee actions",
    /** Muted placeholder for the inline-editable email line when no email is set. */
    addEmail: "Add email",
    /** Header email quick action: copy the address to the clipboard. */
    copyEmail: "Copy email address",
    emailCopied: "Email address copied",
    copyEmailFailed: "Couldn’t copy the email address",
    openBriefingPage: "Open briefing page",
    notFoundTitle: "Attendee not found",
    notFoundDescription:
      "This attendee may have been removed, or you may not have access.",
    errorTitle: "We couldn't load this attendee.",
    loading: "Loading attendee…",
    tabs: {
      overview: "Overview",
      remarks: "Remarks",
      /** Full-page detail labels the activity feed as "History". */
      history: "History",
    },
    // --- Full-page attendee detail (dedicated route). Section titles, states,
    // and controls for the page that replaced the detail drawer. ---
    page: {
      openMenu: "Open menu",
      previousAttendee: "Previous attendee",
      nextAttendee: "Next attendee",
      /** Back-to-list chip: the unscoped list vs. a named guestlist scope. */
      backToAttendees: "Back to attendees",
      backToList: "Back to {name}",
      accessDeniedTitle: "No access",
      accessDeniedDescription:
        "You do not have permission to view this attendee.",
      errorDescription:
        "Something went wrong loading this attendee. Please try again.",
      /** Attendee details block + its "show more/fewer" overflow toggle. */
      detailsTitle: "Attendee details",
      showFewerFields: "Show fewer fields",
      showMoreFields: "Show {count} more fields",
      /** Record-summary block + its left-column row labels. */
      summaryTitle: "Record summary",
      summaryStatus: "Status",
      summaryList: "List",
      summarySubmitted: "Submitted",
      summaryLastUpdated: "Last updated",
      summaryAssignedItems: "Assigned items",
      summaryRemarks: "Remarks",
      /** Check-in summary row (read-only; shown only with `checkin.view`). */
      summaryCheckIn: "Check-in",
      checkInNotCheckedIn: "Not checked in",
      checkInWithActor: "{when} · {name}",
      /**
       * Attendee-date summary: shown only for multi-date events. The header meta
       * line composes the plural-safe `datesCount`/`showDaysCount` labels; the
       * Record-summary rows use `summaryOfTotal` ("6 of 17").
       */
      summaryAttendingDates: "Attending dates",
      summaryShowDays: "Show days",
      summaryOfTotal: "{count} of {total}",
      datesCount: "{count} date",
      datesCountPlural: "{count} dates",
      showDaysCount: "{count} show day",
      showDaysCountPlural: "{count} show days",
      /** Fallback shown when a related attendee's relation type is unknown. */
      relationFallback: "Related",
      latestRemarksTitle: "Latest remarks",
      addRemarkInline: "Add a remark…",
      viewAllRemarks: "View all remarks",
      latestHistoryTitle: "Latest history",
      viewFullHistory: "View full history",
      historyTitle: "History",
      historyEmpty: "No history yet.",
      loadingMore: "Loading…",
      itemsEmpty: "No assigned items",
      /**
       * Item/unit count line. `items` = distinct item types, `units` = total
       * assigned copies — kept as separate plural-safe labels so "3 items · 32
       * units" never reads as "32 items".
       */
      itemsCount: "{count} item",
      itemsCountPlural: "{count} items",
      unitsCount: "{count} unit",
      unitsCountPlural: "{count} units",
      itemsStatusSummary:
        "{approved} approved · {pending} pending · {requested} requested",
      addRelated: "Add",
      /** Remove-item confirm dialog (whole item, all dates). */
      removeItemTitle: "Remove {name}?",
      removeItemDescriptionOne:
        "This removes all {count} active copy of {name} from this attendee.",
      removeItemDescriptionOther:
        "This removes all {count} active copies of {name} from this attendee.",
    },
    /** Editable attending-dates section on the main detail page. */
    dates: {
      title: "Attending dates",
      help: "Items can only use selected dates.",
      saving: "Saving…",
      updated: "Attending dates updated",
      atLeastOne: "Select at least one date for this attendee.",
      conflict: "This date still has assigned items. Remove those items first.",
      conflictWithItems:
        "This date still has assigned items. Remove those items first: {items}.",
    },
  },
  overview: {
    relatedTitle: "Related attendees",
    editFieldAria: "Edit {field}",
    multiSelectSeparator: ", ",
    showAllFields: "Show all fields",
  },
  actionBar: {
    approve: "Approve",
    approveAll: "Approve all",
    decline: "Decline",
    approveSuccess: "Attendee approved.",
    declineSuccess: "Attendee declined.",
    /** Combined-decision toasts — the attendee plus their pending allocations. */
    approveSuccessWithAllocations: "Attendee and {count} allocation approved.",
    approveSuccessWithAllocationsPlural:
      "Attendee and {count} allocations approved.",
    declineSuccessWithAllocations: "Attendee and {count} allocation declined.",
    declineSuccessWithAllocationsPlural:
      "Attendee and {count} allocations declined.",
    /** Scope caption under the decision buttons — says what Approve includes. */
    approveScopeWithAllocations: "Attendee + {count} allocation",
    approveScopeWithAllocationsPlural: "Attendee + {count} allocations",
    approveScopeAttendeeOnly:
      "Attendee only — {count} allocation stays pending",
    approveScopeAttendeeOnlyPlural:
      "Attendee only — {count} allocations stay pending",
    declineConfirmTitle: "Decline attendee?",
    declineConfirmBody:
      "This will decline the attendee and all pending item allocations. Approved or issued items will not be changed.",
    declineConfirmBodyAttendeeOnly: "This will decline the attendee.",
    declineConfirmAction: "Decline attendee",
  },
  changeGuestlist: {
    itemUnavailable: "This item is not available for the selected guestlist.",
  },
  items: {
    sectionTitle: "Assigned items",
    assign: "Assign",
    remove: "Remove",
    more: "More",
    status: {
      pending: "Pending review",
      approved: "Approved",
      requested: "Requested",
      issued: "Issued",
    },
    quantityIncrease: "Increase quantity",
    quantityDecrease: "Decrease quantity",
    quantityLabel: "Quantity",
    saving: "Saving…",
    close: "Close",
    moreAria: "More actions for {name}",
    /** Batch row-action menu in the allocation matrix (cell edits happen in-cell). */
    menu: {
      approvePending: "Approve pending",
      declinePending: "Decline pending",
      revokeApproved: "Revoke approved",
      declineConfirmTitle: "Decline pending allocations?",
      declineConfirmBody:
        "This will decline {count} pending allocation for {name}{scope}.",
      declineConfirmBodyPlural:
        "This will decline {count} pending allocations for {name}{scope}.",
      declineConfirmAction: "Decline pending",
      revokeConfirmTitle: "Revoke approved allocations?",
      revokeConfirmBody:
        "This will revoke {count} approved allocation for {name}{scope}.",
      revokeConfirmBodyPlural:
        "This will revoke {count} approved allocations for {name}{scope}.",
      revokeConfirmAction: "Revoke approved",
      acrossDates: "across {dates}",
      issuedUnchanged: "Issued allocations will not be changed.",
    },
    /** Cell click-affordance hints appended to the cell tooltip/aria label. */
    clickToReview: "click to review",
    clickToEditQuantity: "click to edit quantity",
    noEligibleItems: "No items are available to assign.",
    dateClear: "Clear all",
    noDate: "No date",
    dateAll: "All",
    dateClearShort: "Clear",
    dateShowDays: "Show days",
    findDatePlaceholder: "Find a date…",
    selectedOfCount: "{count} of {total} selected",
    approve: "Approve",
    decline: "Decline",
    revoke: "Revoke",
    assignManySuccess: "Items assigned.",
    updateSuccess: "Assignment updated.",
    updateError: "We couldn't update this assignment. Try again.",
    errors: {
      dateRequired: "Select a date for this item.",
      dateUnavailable: "This item is not available for the selected date.",
      guestlistUnavailable:
        "This item is not available for the selected guestlist.",
      invalidTransition: "This item's status changed. Refresh and try again.",
    },
    removeSuccess: "Item removed.",
    approveSuccess: "Items approved.",
    declineSuccess: "Items declined.",
    revokeSuccess: "Items revoked.",
    reviewSuccess: "Items reviewed.",
    /** Issue toasts stay: check-in shares the item-actions hook (0035). */
    issueSuccess: "Item issued.",
    undoIssueSuccess: "Marked as not issued.",
    // --- Allocation matrix ---
    /** Cell popover review mode + approved-quantity control. */
    approvedQuantity: "Approved quantity",
    approvePending: "Approve {count} pending",
    approveSplit: "Approve {approve} · decline {decline}",
    reviewRemainderHint: "Remaining {count} will be declined.",
    /** Slim amber review toolbar attached above the matrix. */
    needsReviewCount: "{count} allocation needs review",
    needsReviewCountPlural: "{count} allocations need review",
    reviewHelper:
      "Review the highlighted cell below, or approve all pending allocations.",
    reviewHelperPlural:
      "Review highlighted cells below, or approve all pending allocations.",
    reviewHelperAttendeePending:
      "Approving the attendee will also approve these allocations.",
    approvePendingBulk: "Approve pending",
    /** Non-zero cell breakdown parts, joined with " · " (tooltip + cell aria). */
    breakdownApproved: "{count} approved",
    breakdownPending: "{count} pending review",
    breakdownRequested: "{count} requested",
    breakdownIssued: "{count} issued",
    sourceLabel: "Source",
    sourceManual: "Manual",
    requestedBy: "Requested by {source}",
    lastUpdatedBy: "Last updated by {name}",
    /** Cell aria + popover scope. */
    cellAria: "{item}, {column}",
    /** Footer: "35 units allocated across 5 items" (units/items pre-formatted). */
    allocatedAcrossItems: "{units} allocated across {items}",
  },
  remarks: {
    sectionTitle: "Remarks",
    /** Lock badge next to the section title and tab label. */
    internalOnly: "Internal only",
    internalOnlyAria: "Internal only — visible to your team",
    /** Inline notice shown to viewers who can read but not manage remarks. */
    /** Right-aligned remark count in the section header. */
    countNone: "No remarks",
    count: "{count} remark",
    countPlural: "{count} remarks",
    add: "Add remark",
    placeholder: "Add an internal remark for the access team...",
    /** Composer footer reassurance next to the lock icon. */
    visibleToTeam: "Visible to your team only",
    save: "Save remark",
    cancel: "Cancel",
    edit: "Edit remark",
    editAria: "Edit remark",
    saveEdit: "Save",
    /** Primary action inside the empty state that opens the composer. */
    /** Relative day prefix for timestamps created on the current day. */
    /** Toggles for clamped long remark bodies. */
    showMore: "Show more",
    showLess: "Show less",
    addSuccess: "Remark added.",
    addError: "We couldn't add this remark. Try again.",
    updateSuccess: "Remark updated.",
    updateError: "We couldn't update this remark. Try again.",
    deleteSuccess: "Remark deleted.",
    deleteError: "We couldn't delete this remark. Try again.",
    deleteConfirmTitle: "Delete this remark?",
    deleteConfirmDescription:
      "This remark will be removed for everyone. This can't be undone.",
    delete: "Delete remark",
    /** Inline Delete control in the remark edit footer. */
    deleteInline: "Delete",
    edited: "Edited",
    viewOnlyNote: "You can view but not add or edit remarks.",
  },
  related: {
    add: "Add related",
    addTitle: "Link a related attendee",
    addDescription: "Link another attendee in this event.",
    attendeeLabel: "Attendee",
    attendeePlaceholder: "Search by name or ID…",
    relationLabel: "Relationship",
    relationPlaceholder: "Add relation",
    relationNoMatches: "No matching relationship.",
    confirm: "Add link",
    cancel: "Cancel",
    emptyTitle: "No related attendees",
    /** Full-page detail: row overflow-menu trigger + its Edit action. */
    manageAria: "Manage {name}",
    edit: "Edit",
    remove: "Remove",
    noMatches: "No matching attendees.",
    addSuccess: "Related attendee linked.",
    addError: "We couldn't link this attendee. Try again.",
    editTitle: "Edit relationship",
    editConfirm: "Save",
    editSuccess: "Relationship updated.",
    editError: "We couldn't update this relationship. Try again.",
    removeSuccess: "Related attendee unlinked.",
    removeError: "We couldn't unlink this attendee. Try again.",
  },
  /**
   * Translated labels for the controlled relation-type key set
   * (`attendeeRelationTypeKeys` in @runsheet/validation). The combobox shows
   * these labels but stores/sends the stable key; the list renders the label
   * for a stored key. Never surface the raw key to operators.
   */
  relationType: {
    artist: "Artist",
    manager: "Manager",
    plus_one: "Plus-one",
    assistant: "Assistant",
    driver: "Driver",
    parent_guardian: "Parent / guardian",
    group_lead: "Group lead",
    entourage_member: "Entourage member",
    interpreter: "Interpreter",
    speaker_contact: "Speaker contact",
    sponsor_contact: "Sponsor contact",
    crew_lead: "Crew lead",
    security_contact: "Security contact",
    press_contact: "Press contact",
    vip_host: "VIP host",
  },
  activity: {
    loadMore: "Load more",
  },
  /**
   * Dedicated full-page Create Attendee surface (identity, attendee details,
   * attending dates, the initial-items matrix, related attendees, internal
   * note, and the draft summary). Replaces the legacy `form.*` Sheet keys.
   */
  create: {
    title: "Create attendee",
    guestlistLabel: "Guestlist",
    identityTitle: "Identity",
    configuredFor: "Configured for {guestlist}",
    addFieldAria: "Add {label}",
    datesRequired: "Select at least one event date.",
    relatedTitle: "Related attendees",
    addRelation: "Add relation",
    relationPlaceholder: "Set relation",
    removeRelationAria: "Remove link to {name}",
    noteTitle: "Internal note",
    notePlaceholder: "Add internal note…",
    noteExpandedPlaceholder:
      "Context for the access team — special handling, approvals, history…",
    noteHelper: "Only your workspace team can see internal notes.",
    createAnother: "Create another after saving",
    submit: "Create attendee",
    cancel: "Cancel",
    draftName: "New attendee",
    draftBadge: "Draft · unsaved",
    createSuccess: "Attendee created.",
    createError: "We couldn't create this attendee. Try again.",
    createPartial: "Attendee created, but some details couldn't be saved.",
    unsavedTitle: "Discard new attendee?",
    unsavedDescription: "You have unsaved changes that will be lost.",
    unsavedConfirm: "Discard",
    unsavedCancel: "Keep editing",

    // Dedicated create-attendee page (replaces the side-pane create flow).
    draftLabel: "Draft",
    detailsTitle: "Attendee details",
    attendingDatesTitle: "Attending dates",
    attendingDatesHelp: "Items can only use selected dates.",
    itemColumnLabel: "Item",
    teamOnly: "Team only",
    eventColumnLabel: "Event",
    defaultColumnSub: "No date",
    selectDatesHint: "Select attending dates to assign date-specific items.",
    showDayTooltip: "Show day",
    eventDateTooltip: "Event date",
    quantityCellLabel: "{item}, {column}",
    cellUnavailable: "Not available",
    draftSummaryTitle: "Draft summary",
    readyToCreate: "Ready to create",
    summaryEvent: "Event",
    summaryList: "List",
    summaryDates: "Attending dates",
    summaryRelated: "Related attendees",
    summaryRequiredFields: "Required fields",
    requiredComplete: "Complete",
    requiredIncomplete: "Incomplete",
    issuesTitle: "Issues",
    noIssues: "No issues",
    issueNameRequired: "Enter a name.",
    issueEmailInvalid: "Enter a valid email address.",
    issueDatesRequired: "Select at least one attending date.",
    issueFieldsIncomplete: "Complete the required fields.",
  },
  fields: {
    name: "Name",
    namePlaceholder: "Full name",
    email: "Email",
    emailPlaceholder: "name@example.com",
    optional: "Optional",
    checkboxYes: "Yes",
    errors: {
      required: "This field is required.",
      invalidType: "Enter a valid value.",
      invalidOption: "Choose one of the available options.",
    },
  },
  formErrors: {
    nameRequired: "Enter a name.",
    nameTooLong: "Name must be 120 characters or fewer.",
    emailInvalid: "Enter a valid email address.",
    guestlistRequired: "Select a guestlist.",
  },
} as const;
