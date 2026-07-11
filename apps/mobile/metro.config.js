const { getDefaultConfig } = require("expo/metro-config");

// @expo/metro-config auto-configures the pnpm monorepo (workspace root
// watching + module resolution). The only local addition is treating
// drizzle-kit's .sql migration files as source so babel can inline them.
const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push("sql");

module.exports = config;
