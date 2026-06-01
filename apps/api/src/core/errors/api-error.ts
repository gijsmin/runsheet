import type { ErrorCode } from "@runsheet/validation";

export interface ApiErrorOptions {
  cause?: unknown;
  details?: Record<string, unknown>;
  exposeDetails?: boolean;
  path?: string[];
}

/** Application error with a stable client-facing code and optional form path. */
export class ApiError extends Error {
  public readonly code: ErrorCode;
  public readonly details: Record<string, unknown> | undefined;
  public readonly exposeDetails: boolean;
  public readonly path: string[] | undefined;

  constructor(code: ErrorCode, message: string, opts: ApiErrorOptions = {}) {
    super(message, errorCauseOptions(opts.cause));
    this.name = "ApiError";
    this.code = code;
    this.details = opts.details;
    this.exposeDetails = opts.exposeDetails ?? false;
    this.path = opts.path;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

const errorCauseOptions = (cause: unknown): ErrorOptions | undefined =>
  cause === undefined ? undefined : { cause };

/** Throws a typed application error and narrows the call site return type to never. */
export const throwApiError = (
  code: ErrorCode,
  message: string,
  opts?: ApiErrorOptions,
): never => {
  throw new ApiError(code, message, opts);
};

export const isApiError = (err: unknown): err is ApiError =>
  err instanceof ApiError;
