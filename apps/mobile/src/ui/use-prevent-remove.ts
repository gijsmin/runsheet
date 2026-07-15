// usePreventRemove is a stable React Navigation core hook, but expo-router's
// public barrel does not re-export it. It is the only API that registers a
// screen with PreventRemoveContext, which is what tells react-native-screens
// to hold the NATIVE screen until JS resolves the removal. A bare
// `beforeRemove` + `preventDefault()` listener (without this registration)
// lets native pop the screen while JS still blocks it, logging "removed
// natively but didn't get removed from JS state" — unsupported in
// native-stack. Reaching into the vendored path is isolated to this one
// wrapper so no feature/lib code depends on expo-router internals directly.
import { usePreventRemove } from "expo-router/build/react-navigation/core";

export { usePreventRemove };

/** The blocked navigation action handed to the usePreventRemove callback. */
export type PreventRemoveAction = Parameters<
  Parameters<typeof usePreventRemove>[1]
>[0]["data"]["action"];
