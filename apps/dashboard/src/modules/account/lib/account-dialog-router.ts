import type { useRouter } from "@tanstack/react-router";
import {
  type AccountTab,
  withAccountDialogSearch,
  withoutAccountDialogSearch,
} from "./account-dialog-search";

type Router = ReturnType<typeof useRouter>;

const currentSearch = (router: Router): Record<string, unknown> =>
  router.state.location.search as Record<string, unknown>;

const currentPathname = (router: Router): string =>
  router.state.location.pathname;

/**
 * Opens the account dialog at the given tab. Uses `replace: false` so
 * the browser's back button closes the dialog and returns to the prior
 * URL.
 */
export const openAccountDialog = (
  router: Router,
  tab: AccountTab = "profile",
): Promise<void> =>
  router.navigate({
    to: currentPathname(router),
    search: withAccountDialogSearch(currentSearch(router), tab),
    replace: false,
  });

/**
 * Switches the active account tab without polluting history.
 */
export const setAccountTab = (router: Router, tab: AccountTab): Promise<void> =>
  router.navigate({
    to: currentPathname(router),
    search: withAccountDialogSearch(currentSearch(router), tab),
    replace: true,
  });

/**
 * Closes the dialog by stripping the `account` key from the current
 * URL search; the pathname and all unrelated search params are
 * preserved. Uses `replace: true` so close does not add a history
 * entry.
 */
export const closeAccountDialog = (router: Router): Promise<void> =>
  router.navigate({
    to: currentPathname(router),
    search: withoutAccountDialogSearch(currentSearch(router)),
    replace: true,
  });
