import { createSchema, createYoga } from "graphql-yoga";
import { describe, expect, it } from "vitest";
import { useMaxTokens } from "./max-tokens";

// Built inside a function (not at module scope) so `useMaxTokens` — a Yoga
// plugin factory that only shares React's `use*` naming — isn't misread as a
// top-level React hook call.
const buildTestYoga = () =>
  createYoga({
    schema: createSchema({
      typeDefs: /* GraphQL */ `
        type Query {
          hello: String
        }
      `,
      resolvers: { Query: { hello: () => "hi" } },
    }),
    // Small cap so the test document does not need to be enormous.
    plugins: [useMaxTokens(50)],
    // Surface the real parse error instead of the default "Unexpected error."
    // mask, so the assertion can prove the cap (not just that some error fired).
    maskedErrors: false,
  });

const post = (yoga: ReturnType<typeof buildTestYoga>, query: string) =>
  yoga.fetch("http://yoga/graphql", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query }),
  });

describe("useMaxTokens", () => {
  const yoga = buildTestYoga();

  it("allows an operation under the token cap", async () => {
    const res = await post(yoga, "{ hello }");
    const body = (await res.json()) as { data?: unknown; errors?: unknown };
    expect(body.errors).toBeUndefined();
    expect(body.data).toEqual({ hello: "hi" });
  });

  it("rejects an operation over the token cap at parse time", async () => {
    // Each `aN: hello` alias is ~3 tokens; 100 of them blow past the 50 cap
    // while staying at depth 1 — the breadth case depth limiting cannot catch.
    const aliasBomb = Array.from(
      { length: 100 },
      (_, i) => `a${i}: hello`,
    ).join(" ");
    const res = await post(yoga, `{ ${aliasBomb} }`);
    const body = (await res.json()) as {
      data?: unknown;
      errors?: { message: string }[];
    };
    expect(body.data).toBeUndefined();
    expect(body.errors?.[0]?.message).toMatch(/token/i);
  });
});
