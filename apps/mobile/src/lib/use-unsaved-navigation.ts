import { useNavigation } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

/** Intercepts stack, gesture, and Android back navigation while a form is dirty. */
export const useUnsavedNavigation = (dirty: boolean) => {
  const navigation = useNavigation();
  const bypassNext = useRef(false);
  const [pendingAction, setPendingAction] = useState<
    Parameters<typeof navigation.dispatch>[0] | null
  >(null);

  useEffect(
    () =>
      navigation.addListener("beforeRemove", (event) => {
        if (bypassNext.current) {
          bypassNext.current = false;
          return;
        }
        if (!dirty) return;
        event.preventDefault();
        setPendingAction(event.data.action);
      }),
    [dirty, navigation],
  );

  const allowNext = useCallback(() => {
    bypassNext.current = true;
  }, []);

  const discard = useCallback(() => {
    const action = pendingAction;
    setPendingAction(null);
    if (action) {
      bypassNext.current = true;
      navigation.dispatch(action);
    }
  }, [navigation, pendingAction]);

  const stay = useCallback(() => setPendingAction(null), []);

  return { allowNext, discard, stay, visible: pendingAction !== null };
};
