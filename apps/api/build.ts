import { buildNodeBundle } from "@runsheet/builder";

await buildNodeBundle({
  entryPoints: ["./run.ts", "./healthcheck.ts", "./instrument.ts"],
  outdir: "dist",
});
