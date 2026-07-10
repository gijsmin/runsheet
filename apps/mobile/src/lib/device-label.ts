import * as Device from "expo-device";

/** Non-authoritative device label sent with mobile login for the session list. */
export const deviceLabel = (): string | null =>
  Device.deviceName ?? Device.modelName ?? null;
