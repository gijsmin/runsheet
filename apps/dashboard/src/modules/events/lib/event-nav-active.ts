type ResolveNestedNavParentActiveInput = {
  parentMatches: boolean;
  hasActiveChild: boolean;
};

/** Keeps expandable parents open for child routes without styling the parent as the active page. */
export const resolveNestedNavParentActive = ({
  parentMatches,
  hasActiveChild,
}: ResolveNestedNavParentActiveInput): boolean =>
  parentMatches && !hasActiveChild;
