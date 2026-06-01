import {
  type CaptureProviderOptions,
  createCaptureProvider,
} from "./capture.provider";
import type { MailProvider } from "./provider.types";
import { createResendProvider } from "./resend.provider";

export type CreateMailProviderOptions =
  | { provider: "resend"; apiKey: string }
  | { provider: "capture"; capture?: CaptureProviderOptions };

/**
 * Builds the mail provider selected by `options.provider`. The API config
 * layer is responsible for translating env vars to this shape.
 */
export const createMailProvider = (
  options: CreateMailProviderOptions,
): MailProvider => {
  if (options.provider === "resend") {
    if (!options.apiKey) {
      throw new Error("createMailProvider: resend provider requires an apiKey");
    }
    return createResendProvider({ apiKey: options.apiKey });
  }
  return createCaptureProvider(options.capture);
};
