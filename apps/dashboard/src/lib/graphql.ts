import { initGraphQLTada } from "gql.tada";
import type { introspection } from "../../graphql-env.d.ts";

export const graphql = initGraphQLTada<{
  disableMasking: true;
  introspection: introspection;
  scalars: {
    ID: string;
    DateTime: string;
    JSON: unknown;
  };
}>();

export type {
  FragmentOf,
  ResultOf,
  TadaDocumentNode,
  VariablesOf,
} from "gql.tada";
