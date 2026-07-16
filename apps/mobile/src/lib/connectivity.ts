import * as Network from "expo-network";
import { devLog } from "./dev-log";

/**
 * Dev-only capture seam: the simulator has no airplane mode, so offline
 * design states are staged by launching Metro with
 * `EXPO_PUBLIC_FORCE_OFFLINE=1`. Never true in release builds.
 */
const forceOffline = __DEV__ && process.env.EXPO_PUBLIC_FORCE_OFFLINE === "1";

/**
 * Interface-level connectivity. A connected interface does not guarantee API
 * reachability — request outcomes refine this (see sync status's
 * `apiReachable`). Used as the pre-dispatch gate so non-idempotent sends
 * never race an obviously dead network.
 */
export const isDeviceOnline = async (): Promise<boolean> => {
  if (forceOffline) return false;
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected === true;
  } catch {
    devLog("connectivity.check_failed", {});
    return false;
  }
};

/** Fires on every network-state change with the new connected flag. */
export const onConnectivityChange = (
  listener: (connected: boolean) => void,
): (() => void) => {
  if (forceOffline) return () => {};
  const subscription = Network.addNetworkStateListener((state) => {
    listener(state.isConnected === true);
  });
  return () => subscription.remove();
};
