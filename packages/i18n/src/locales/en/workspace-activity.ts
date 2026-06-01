export const workspaceActivity = {
  title: "Activity",
  subtitle: "Everything that happened in this workspace.",
  filters: {
    mobile: "Filters",
    types: {
      placeholder: "Activity type",
    },
    actors: {
      placeholder: "Actor",
      empty: "No actors found.",
    },
    options: {
      empty: "No options.",
    },
    chips: {
      fallbackPrefix: "Filter",
      removeAria: "Remove {label}",
    },
    eventScoped: {
      label: "Include event activity",
    },
    dateRange: {
      label: "Date range",
      since: "Start date",
      until: "End date",
      reset: "Reset",
      apply: "Apply",
      invalid: "Invalid date range",
    },
    clear: "Clear filters",
  },
  empty: {
    title: "No activity matches these filters.",
    unfilteredTitle: "No activity yet.",
    clearFilters: "Clear filters",
  },
  loadMore: "Load more",
  refresh: "Refresh",
  error: {
    title: "We couldn't load activity.",
    retry: "Retry",
    description: "Refresh and try again.",
  },
  forbidden: "You don't have permission to view workspace activity.",
} as const;
