import * as Network from "expo-network";
import { devLog } from "./dev-log";

/**
 * Interface-level connectivity. A connected interface does not guarantee API
 * reachability — request outcomes refine this (see sync status's
 * `apiReachable`). Used as the pre-dispatch gate so non-idempotent sends
 * never race an obviously dead network.
 */
export const isDeviceOnline = async (): Promise<boolean> => {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected === true;
  } catch (cause) {
    devLog("connectivity.check_failed", { cause: String(cause) });
    return false;
  }
};

/** Fires on every network-state change with the new connected flag. */
export const onConnectivityChange = (
  listener: (connected: boolean) => void,
): (() => void) => {
  const subscription = Network.addNetworkStateListener((state) => {
    listener(state.isConnected === true);
  });
  return () => subscription.remove();
};
