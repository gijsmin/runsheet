import { zodResolver as upstream } from "@hookform/resolvers/zod";
import type { FieldValues, Resolver } from "react-hook-form";

// Re-typed wrapper around `@hookform/resolvers/zod`'s `zodResolver`.
//
// The upstream `Zod3Type` overload requires `_def.typeName` (Zod 3); the
// `z4.$ZodType` overload pins `_zod.version.minor === 0` (Zod 4.0.x). The
// installed zod is 4.4.x, so both overloads fail at the type level even
// though `zodResolver` accepts the schema at runtime. This helper takes a
// permissive schema shape and returns a typed `Resolver` so individual
// forms don't need per-call casts. Runtime is the upstream resolver — only
// the type signature is reshaped.

type ZodSchemaLike<Output, Input> = {
  readonly _output: Output;
  readonly _input: Input;
};

export const zodResolver = <Input extends FieldValues, Output>(
  schema: ZodSchemaLike<Output, Input>,
): Resolver<Input, unknown, Output> =>
  upstream(schema as never) as Resolver<Input, unknown, Output>;
