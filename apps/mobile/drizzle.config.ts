import { defineConfig } from "drizzle-kit";

// Local (on-device) SQLite schema. Migrations are generated with
// `pnpm --filter @runsheet/mobile db:generate` and applied at app boot.
export default defineConfig({
  dialect: "sqlite",
  driver: "expo",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
});
