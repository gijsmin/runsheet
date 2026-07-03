import { z } from "@runsheet/validation";

/**
 * Converts a Zod schema to the draft-07 JSON Schema Fastify expects. Exported
 * so routes can attach `body`/`querystring`/`params` request schemas, letting
 * Fastify reject malformed input with a 400 before the handler runs.
 */
export const toFastifyJsonSchema = (schema: z.ZodTypeAny): unknown =>
  z.toJSONSchema(schema, { target: "draft-07" });

/** Converts a status-code map of Zod schemas to Fastify response schemas. */
export const responseSchemas = (
  schemas: Record<number, z.ZodTypeAny>,
): Record<number, unknown> =>
  Object.fromEntries(
    Object.entries(schemas).map(([status, schema]) => [
      Number(status),
      toFastifyJsonSchema(schema),
    ]),
  );

/** Shared REST success response schema for `{ success: true }` endpoints. */
export const successResponseSchema = z
  .object({
    success: z.literal(true),
  })
  .strict();

/** Shared REST error envelope schema emitted by the centralized error handler. */
export const errorResponseSchema = z
  .object({
    error: z
      .object({
        code: z.string(),
        message: z.string(),
      })
      .strict(),
  })
  .strict();

/** Shared rate-limit response documented for unauthenticated auth surfaces. */
export const rateLimitedResponseSchema = z
  .object({
    error: z.literal("rate_limited"),
  })
  .strict();
