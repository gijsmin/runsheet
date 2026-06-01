import { buildDocker, buildScripts } from "@runsheet/builder";

await buildScripts({
  docker: async () => {
    await buildDocker({
      entryPoints: ["./run.ts", "./healthcheck.ts"],
      outdir: "dist",
    });
  },
});
