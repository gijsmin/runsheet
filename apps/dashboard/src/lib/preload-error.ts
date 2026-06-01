const PRELOAD_ERROR_RELOAD_KEY = "runsheet.preloadErrorReloaded";

export type PreloadErrorReloadDecision = "reload" | "ignore";

/** Returns whether a failed dynamic import should trigger a one-time reload. */
export const getPreloadErrorReloadDecision = ({
  alreadyReloaded,
}: {
  alreadyReloaded: boolean;
}): PreloadErrorReloadDecision => (alreadyReloaded ? "ignore" : "reload");

/** Installs Vite's stale chunk reload handler for replaced deployment assets. */
export const installPreloadErrorHandler = (
  target: Window = window,
): (() => void) => {
  const onPreloadError = (event: Event) => {
    event.preventDefault();
    const decision = getPreloadErrorReloadDecision({
      alreadyReloaded: readReloadAttempted(target),
    });
    if (decision === "ignore") return;
    writeReloadAttempted(target);
    target.location.reload();
  };

  target.addEventListener("vite:preloadError", onPreloadError);
  return () => target.removeEventListener("vite:preloadError", onPreloadError);
};

const readReloadAttempted = (target: Window): boolean => {
  try {
    return target.sessionStorage.getItem(PRELOAD_ERROR_RELOAD_KEY) === "1";
  } catch {
    return false;
  }
};

const writeReloadAttempted = (target: Window): void => {
  try {
    target.sessionStorage.setItem(PRELOAD_ERROR_RELOAD_KEY, "1");
  } catch {
    // If sessionStorage is unavailable, reload once for the current event.
  }
};
