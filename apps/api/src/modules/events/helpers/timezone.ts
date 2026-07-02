import { ApiError } from "@/core/errors/api-error";

let supportedTimezones: ReadonlySet<string> | null = null;

/** Throws `INVALID_INPUT` when the timezone is not supported by the current runtime. */
export function assertSupportedTimezone(timezone: string): void {
  supportedTimezones ??= new Set(Intl.supportedValuesOf("timeZone"));
  if (!supportedTimezones.has(timezone)) {
    throw new ApiError("INVALID_INPUT", "Unsupported timezone", {
      details: { timezone },
    });
  }
}
