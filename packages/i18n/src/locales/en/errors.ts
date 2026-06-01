export const errors = {
  forbidden: "You don't have access to do that.",
  generic: "Something went wrong. Please try again.",
  invalidRequest: "Check your input and try again.",
  network: "We couldn't reach the server. Check your connection and try again.",
  notFoundTitle: "Page not found.",
  notFoundBody: "The page may have moved, or you may not have access.",
  notFoundCta: "Go home",
  rateLimited: "Too many attempts. Wait a moment and try again.",
  sessionUnavailableTitle: "We couldn't load your session.",
  sessionUnavailableBody: "Refresh and try again.",
  unauthenticated: "Your session has expired. Sign in again.",
} as const;
