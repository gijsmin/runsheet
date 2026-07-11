import * as Crypto from "expo-crypto";

/** Client-generated uuids: local row ids and idempotency keys. */
export const newLocalId = (): string => Crypto.randomUUID();
