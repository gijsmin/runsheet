import { createSchema, createYoga } from "graphql-yoga";
import { describe, expect, it } from "vitest";
import { usePersistedOperationAllowlist } from "./persisted-operations";

const MANIFEST = { HelloOp: "query HelloOp { hello }" };

// Built inside a function (not module scope) so `usePersistedOperationAllowlist`
// — which only shares React's `use*` naming — isn't misread as a top-level hook.
const buildYoga = (allowArbitrary: boolean) =>
  createYoga({
    schema: createSchema({
      typeDefs: /* GraphQL */ `
        type Query {
          hello: String
        }
      `,
      resolvers: { Query: { hello: () => "hi" } },
    }),
    plugins: [usePersistedOperationAllowlist(MANIFEST, allowArbitrary)],
    maskedErrors: false,
  });

const post = async (yoga: ReturnType<typeof buildYoga>, body: unknown) => {
  const res = await yoga.fetch("http://yoga/graphql", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await res.json()) as {
    data?: unknown;
    errors?: { message: string }[];
  };
};

const persistedRequest = (id: string) => ({
  extensions: { persistedQuery: { version: 1, sha256Hash: id } },
});

describe("usePersistedOperationAllowlist", () => {
  describe("production (allowArbitrary = false)", () => {
    const yoga = buildYoga(false);

    it("runs a persisted operation that is in the manifest", async () => {
      const body = await post(yoga, persistedRequest("HelloOp"));
      expect(body.errors).toBeUndefined();
      expect(body.data).toEqual({ hello: "hi" });
    });

    it("rejects an arbitrary (non-persisted) operation", async () => {
      const body = await post(yoga, { query: "{ hello }" });
      expect(body.data).toBeUndefined();
      expect(body.errors?.[0]?.message).toMatch(/persisted/i);
    });

    it("rejects an unknown persisted id", async () => {
      const body = await post(yoga, persistedRequest("NotInManifest"));
      expect(body.data).toBeUndefined();
      expect(body.errors?.length ?? 0).toBeGreaterThan(0);
    });
  });

  describe("non-production (allowArbitrary = true)", () => {
    const yoga = buildYoga(true);

    it("allows an arbitrary operation", async () => {
      const body = await post(yoga, { query: "{ hello }" });
      expect(body.errors).toBeUndefined();
      expect(body.data).toEqual({ hello: "hi" });
    });

    it("still runs a persisted operation from the manifest", async () => {
      const body = await post(yoga, persistedRequest("HelloOp"));
      expect(body.errors).toBeUndefined();
      expect(body.data).toEqual({ hello: "hi" });
    });
  });
});
