import depthLimit from "graphql-depth-limit";
import type { Plugin } from "graphql-yoga";

/**
 * Adds the `graphql-depth-limit` validation rule to the Yoga validation phase.
 * Yoga 5 does not expose `validationRules` at the top level — rules are added
 * via the envelop `onValidate` hook.
 */
export const useDepthLimit = (maxDepth: number): Plugin => {
  const rule = depthLimit(maxDepth);
  return {
    onValidate({ addValidationRule }) {
      addValidationRule(rule);
    },
  };
};
