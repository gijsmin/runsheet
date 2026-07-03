import { parse } from "graphql";
import type { Plugin } from "graphql-yoga";

/**
 * Caps the number of lexer tokens graphql-js will accept in a single operation
 * document via `parse`'s built-in `maxTokens`. Depth is bounded separately by
 * {@link useDepthLimit} and connection page sizes are clamped per field; this
 * additionally bounds document *breadth* — alias bombs and huge flat selection
 * sets that stay within the depth limit yet multiply work. A document over the
 * cap is rejected at parse time with a syntax error, before validation or
 * execution.
 *
 * Implemented through `setParseFn` because this envelop version's `onParse`
 * payload exposes no `setParseOptions`. A malicious oversized document is always
 * a fresh string (parser-cache miss), so the cap is always enforced on parse;
 * the cache only ever stores documents that already passed.
 */
export const useMaxTokens = (maxTokens: number): Plugin => ({
  onParse({ setParseFn }) {
    setParseFn((source, options) => parse(source, { ...options, maxTokens }));
  },
});
