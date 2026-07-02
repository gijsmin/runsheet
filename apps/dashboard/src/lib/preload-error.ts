const PRELOAD_ERROR_RELOAD_KEY = "runsheet.preloadErrorReloaded";

/** Installs Vite's stale chunk reload handler for replaced deployment assets. */
export const installPreloadErrorHandler = (
  target: Window = window,
): (() => void) => {
  const onPreloadError = (event: Event) => {
    event.preventDefault();
    if (readReloadAttempted(target)) return;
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
