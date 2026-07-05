const AUTH_SESSION_LOST_EVENT = "runsheet:auth-session-lost";
const AUTH_SESSION_RESTORED_EVENT = "runsheet:auth-session-restored";

type AuthSessionHandler = () => void;

const isBrowserRuntime = (): boolean => typeof window !== "undefined";

export const emitAuthSessionLost = (): void => {
  if (isBrowserRuntime()) {
    window.dispatchEvent(new Event(AUTH_SESSION_LOST_EVENT));
  }
};

export const emitAuthSessionRestored = (): void => {
  if (isBrowserRuntime()) {
    window.dispatchEvent(new Event(AUTH_SESSION_RESTORED_EVENT));
  }
};

export const listenAuthSessionLost = (
  handler: AuthSessionHandler,
): (() => void) => listenAuthSessionEvent(AUTH_SESSION_LOST_EVENT, handler);

export const listenAuthSessionRestored = (
  handler: AuthSessionHandler,
): (() => void) => listenAuthSessionEvent(AUTH_SESSION_RESTORED_EVENT, handler);

const listenAuthSessionEvent = (
  eventName: string,
  handler: AuthSessionHandler,
): (() => void) => {
  if (!isBrowserRuntime()) return () => {};
  window.addEventListener(eventName, handler);
  return () => window.removeEventListener(eventName, handler);
};
