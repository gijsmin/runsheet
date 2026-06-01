import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { previewData } from "../preview/preview-data";
import { TEMPLATE_KEYS } from "../registry";
import { renderEmail } from "../render";
import type { EmailInput } from "../schemas";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "..", "dist-emails");

const main = async () => {
  await mkdir(outDir, { recursive: true });
  for (const templateKey of TEMPLATE_KEYS) {
    const payload = {
      ...(previewData[templateKey] as object),
      templateKey,
      locale: "en",
    } as unknown as EmailInput;
    const out = await renderEmail(payload);
    const htmlFile = join(outDir, `${templateKey}.html`);
    const txtFile = join(outDir, `${templateKey}.txt`);
    await writeFile(htmlFile, out.html, "utf8");
    await writeFile(txtFile, out.text, "utf8");
  }
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
