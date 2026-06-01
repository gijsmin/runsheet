import { typeDefs } from "@generated/type-defs";
import { makeExecutableSchema } from "@graphql-tools/schema";
import { useDisableIntrospection as createDisableIntrospectionPlugin } from "@graphql-yoga/plugin-disable-introspection";
import { logger } from "@runsheet/observability";
import type { FastifyReply, FastifyRequest } from "fastify";
import { createYoga, type YogaServerInstance } from "graphql-yoga";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { resolvers } from "@/modules/resolvers";
import { maskGraphQLError } from "../errors/graphql-error";
import { createGraphQLContext, type GraphQLContext } from "./context";
import { useDepthLimit } from "./plugins/depth-limit";
import { operationLoggerPlugin } from "./plugins/operation-logger";
import { scalarResolvers } from "./scalars";

const GRAPHQL_DEPTH_LIMIT = 10;

export type YogaServerContext = {
  req: FastifyRequest;
  reply: FastifyReply;
};

export type BuildYogaOptions = {
  appContext: AppContext;
};

const schema = makeExecutableSchema({
  typeDefs,
  resolvers: {
    ...scalarResolvers,
    ...resolvers,
  },
});

/** Builds the Yoga server mounted by Fastify for the GraphQL endpoint. */
export const buildYoga = ({
  appContext,
}: BuildYogaOptions): YogaServerInstance<YogaServerContext, GraphQLContext> => {
  const yogaLogger = logger.child({ component: "yoga" });

  return createYoga<YogaServerContext, GraphQLContext>({
    schema,
    context: ({ req, reply }) =>
      createGraphQLContext({ req, reply }, appContext),
    graphqlEndpoint: "/graphql",
    graphiql: !env.isProduction,
    maskedErrors: {
      maskError: maskGraphQLError,
      errorMessage: "Unexpected error",
    },
    plugins: [
      useDepthLimit(GRAPHQL_DEPTH_LIMIT),
      ...(env.isProduction ? [createDisableIntrospectionPlugin()] : []),
      operationLoggerPlugin,
    ],
    // Yoga's internal logging fires for every response with errors, including
    // expected client errors (e.g. logged-out `me` → UNAUTHENTICATED), with no
    // detail. Genuine internal errors are logged with full context by
    // `maskGraphQLError`, so route Yoga's own logs to `debug` and carry the
    // discarded args through for when you actually drop to debug.
    logging: {
      debug: (...args: unknown[]) =>
        yogaLogger.debug({ msg: "yoga.debug", detail: args }),
      info: (...args: unknown[]) =>
        yogaLogger.debug({ msg: "yoga.info", detail: args }),
      warn: (...args: unknown[]) =>
        yogaLogger.debug({ msg: "yoga.warn", detail: args }),
      error: (...args: unknown[]) =>
        yogaLogger.debug({ msg: "yoga.error", detail: args }),
    },
  });
};
