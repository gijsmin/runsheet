import type { Resolvers } from "@generated/resolvers";
import { GraphQLDateTime, GraphQLJSON } from "graphql-scalars";

export const scalarResolvers = {
  DateTime: GraphQLDateTime,
  JSON: GraphQLJSON,
} satisfies Pick<Resolvers, "DateTime" | "JSON">;
