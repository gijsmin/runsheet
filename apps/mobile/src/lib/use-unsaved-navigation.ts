import { useNavigation } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  type PreventRemoveAction,
  usePreventRemove,
} from "@/ui/use-prevent-remove";

/**
 * Confirms before leaving a dirty form. Built on usePreventRemove (not a bare
 * `beforeRemove` listener) so react-native-screens holds the native screen
 * until the user decides — a bare listener lets native pop the screen while JS
 * blocks it, which is unsupported in native-stack and logs "removed natively
 * but didn't get removed from JS state".
 *
 * While dirty, the blocked navigation action is captured and a confirm dialog
 * is shown. `discard` (and the programmatic `allowNext` used after a
 * successful save) lift the guard for one navigation by setting `bypass`,
 * which drops preventRemove to false on the next render; an effect then
 * replays the captured action past the now-open guard.
 */
export const useUnsavedNavigation = (dirty: boolean) => {
  const navigation = useNavigation();
  const [pendingAction, setPendingAction] =
    useState<PreventRemoveAction | null>(null);
  const [bypass, setBypass] = useState(false);

  usePreventRemove(dirty && !bypass, ({ data }) => {
    setPendingAction(data.action);
  });

  useEffect(() => {
    if (!bypass) return;
    const action = pendingAction;
    setPendingAction(null);
    setBypass(false);
    if (action) navigation.dispatch(action);
  }, [bypass, pendingAction, navigation]);

  const allowNext = useCallback(() => setBypass(true), []);
  const discard = useCallback(() => setBypass(true), []);
  const stay = useCallback(() => setPendingAction(null), []);

  return {
    allowNext,
    discard,
    stay,
    // Suppressed while bypassing so a successful save doesn't flash the dialog.
    visible: pendingAction !== null && !bypass,
  };
};
