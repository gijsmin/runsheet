import type { ErrorCode } from "@runsheet/validation";

export class BillingLimitUsageError extends Error {
  public readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = "BillingLimitUsageError";
    this.code = code;
    Object.setPrototypeOf(this, BillingLimitUsageError.prototype);
  }
}
