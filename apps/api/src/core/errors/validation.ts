import { type ErrorCode, getCustomIssueCode, z } from "@runsheet/validation";
import { ApiError } from "./api-error";

/** Parses input with a Zod schema and exposes validation failures as a typed client error. */
export const parseInput = <T extends z.ZodTypeAny>(
  schema: T,
  input: unknown,
  options: {
    code?: Extract<ErrorCode, "INVALID_INPUT" | "INVALID_FILTER">;
  } = {},
): z.infer<T> => {
  try {
    return schema.parse(input);
  } catch (err) {
    if (err instanceof z.ZodError) {
      const customIssue = err.issues.find(
        (issue) => getCustomIssueCode(issue) !== undefined,
      );
      const customCode = getCustomIssueCode(customIssue);
      if (customCode !== undefined) {
        const path = customIssue?.path.map(String);
        throw new ApiError(customCode, "Invalid input", {
          details: { issues: err.issues },
          ...(path ? { path } : {}),
        });
      }
      const path = err.issues[0]?.path.map(String);
      throw new ApiError(options.code ?? "INVALID_INPUT", "Invalid input", {
        details: { issues: err.issues },
        ...(path && path.length > 0 ? { path } : {}),
      });
    }
    throw err;
  }
};
