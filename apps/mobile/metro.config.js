const { getSentryExpoConfig } = require("@sentry/react-native/metro");

// @expo/metro-config auto-configures the pnpm monorepo (workspace root
// watching + module resolution). The only local addition is treating
// drizzle-kit's .sql migration files as source so babel can inline them.
const config = getSentryExpoConfig(__dirname, { includeWebReplay: false });
config.resolver.sourceExts.push("sql");

module.exports = config;
