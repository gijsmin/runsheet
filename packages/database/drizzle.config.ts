import { loadRootEnv } from "@runsheet/config/load-env";
import { defineConfig } from "drizzle-kit";

// drizzle-kit is a CLI tool that runs in its own process, so it doesn't go
// through the API config. Load the repo-root `.env` so DATABASE_URL is set for
// the `db:*` commands (push/migrate/studio); real platform env still wins.
loadRootEnv();

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
