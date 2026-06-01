/**
 * Resolves the href for Enterprise "Contact us" CTAs. Defaults to the
 * documented mailto. A future spec may add an in-app contact route — once it
 * exists, pass it via `inAppRoute` and this helper returns it.
 *
 * `rg "contact|sales" apps/dashboard/src/routes` confirmed no in-app route
 * exists at the time of writing (2026-05).
 */

const DEFAULT_MAILTO = "mailto:sales@runsheet.events";

type Options = {
  inAppRoute?: string;
};

export const resolveEnterpriseContactHref = (options: Options = {}): string => {
  if (options.inAppRoute && options.inAppRoute.length > 0) {
    return options.inAppRoute;
  }
  return DEFAULT_MAILTO;
};
