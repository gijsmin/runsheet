import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import { StyleSheet, View } from "react-native";

type SheetHostController = {
  set: (id: string, node: ReactNode) => void;
  remove: (id: string) => void;
  subscribe: (listener: () => void) => () => void;
  entries: () => ReadonlyMap<string, ReactNode>;
};

const SheetHostContext = createContext<SheetHostController | null>(null);

/**
 * Same-window portal target for bottom sheets. `Screen` mounts one provider
 * per screen, with the host slot OUTSIDE its SafeAreaView so a sheet overlays
 * the full window (Yoga offsets absolute children by the parent's padding).
 * Sheets bind to the nearest host, so a sheet opened inside a modal form
 * covers that modal, and Maestro can drive sheet content (unlike the native
 * Modal, which lives in a separate window the iOS driver cannot traverse).
 */
export const SheetHostProvider = ({ children }: { children: ReactNode }) => {
  const controller = useMemo<SheetHostController>(() => {
    const map = new Map<string, ReactNode>();
    const listeners = new Set<() => void>();
    const notify = () => {
      for (const listener of listeners) listener();
    };
    return {
      set: (id, node) => {
        map.set(id, node);
        notify();
      },
      remove: (id) => {
        if (map.delete(id)) notify();
      },
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      entries: () => map,
    };
  }, []);

  return (
    <SheetHostContext.Provider value={controller}>
      {children}
    </SheetHostContext.Provider>
  );
};

/** Renders whatever sheets are currently teleported to this host. */
export const SheetHost = () => {
  const controller = useContext(SheetHostContext);
  const [, setVersion] = useState(0);

  useEffect(() => {
    if (!controller) return;
    return controller.subscribe(() => setVersion((v) => v + 1));
  }, [controller]);

  if (!controller) return null;
  const nodes = [...controller.entries()];
  if (nodes.length === 0) return null;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {nodes.map(([id, node]) => (
        <View key={id} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {node}
        </View>
      ))}
    </View>
  );
};

/** Teleports `node` into the nearest sheet host while `active` is true. */
export const useSheetSlot = (node: ReactNode, active: boolean): void => {
  const controller = useContext(SheetHostContext);
  const id = useId();
  const set = controller?.set;
  const remove = controller?.remove;

  useEffect(() => {
    if (!set || !remove || !active) return;
    set(id, node);
  });

  const cleanup = useCallback(() => {
    remove?.(id);
  }, [remove, id]);

  useEffect(() => {
    if (!active) cleanup();
    return cleanup;
  }, [active, cleanup]);
};
