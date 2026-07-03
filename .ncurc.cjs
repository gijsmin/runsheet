// Keep `graphql` on 16.x: graphql-yoga / graphql-scalars / urql peer-lock ^16, no v17
// support yet (checked 2026-07-03). Drop this once yoga's peer allows ^17.
// CommonJS because the installed ncu (19.3.2) doesn't load ESM config.
module.exports = {
  target: (name) => (name === "graphql" ? "minor" : "latest"),
};
