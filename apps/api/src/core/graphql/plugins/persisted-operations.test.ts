import { createSchema, createYoga } from "graphql-yoga";
import { describe, expect, it } from "vitest";
import dashboardManifest from "../persisted-operations.generated.json";
import mobileManifest from "../persisted-operations.mobile.generated.json";
import {
  mergePersistedOperationManifests,
  usePersistedOperationAllowlist,
} from "./persisted-operations";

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

describe("mergePersistedOperationManifests", () => {
  it("merges disjoint manifests deterministically", () => {
    const merged = mergePersistedOperationManifests(
      { A: "query A { a }" },
      { B: "query B { b }" },
    );
    expect(merged).toEqual({ A: "query A { a }", B: "query B { b }" });
  });

  it("tolerates identical duplicates", () => {
    const merged = mergePersistedOperationManifests(
      { A: "query A { a }" },
      { A: "query A { a }" },
    );
    expect(merged).toEqual({ A: "query A { a }" });
  });

  it("throws on a colliding documentId with a different document", () => {
    expect(() =>
      mergePersistedOperationManifests(
        { A: "query A { a }" },
        { A: "query A { b }" },
      ),
    ).toThrow(/collide/i);
  });

  it("real dashboard and mobile manifests merge without collisions", () => {
    const dashboard: Record<string, string> = dashboardManifest;
    const mobile: Record<string, string> = mobileManifest;
    expect(Object.keys(mobile).length).toBeGreaterThan(0);
    // Ids shared between the clients must carry byte-identical documents
    // (deliberate reuse); everything else must be uniquely named.
    for (const [id, document] of Object.entries(mobile)) {
      const dashboardDocument = dashboard[id];
      if (dashboardDocument !== undefined) {
        expect(dashboardDocument).toBe(document);
      }
    }
    // The exact merge the server performs at boot must not throw.
    expect(() =>
      mergePersistedOperationManifests(dashboard, mobile),
    ).not.toThrow();
  });
});
