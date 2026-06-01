import { defineConfig } from "drizzle-kit";

// drizzle-kit is a CLI tool that runs in its own process.
export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
