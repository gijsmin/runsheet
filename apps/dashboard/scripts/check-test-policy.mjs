import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";

const root = fileURLToPath(new URL("../src", import.meta.url));

const forbiddenFileSuffixes = [".test.tsx"];
const forbiddenPatterns = [
  { label: "React Testing Library", pattern: /@testing-library\// },
  { label: "jsdom", pattern: /\bjsdom\b/ },
  { label: "JSX render helper", pattern: /\brender\s*\(/ },
  {
    label: "React static render helper",
    pattern: /\brenderToStaticMarkup\s*\(/,
  },
];

const testFiles = [];

const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(path);
      continue;
    }
    if (entry.name.includes(".test.")) testFiles.push(path);
  }
};

walk(root);

const failures = [];

for (const file of testFiles) {
  const displayPath = relative(process.cwd(), file);
  if (forbiddenFileSuffixes.some((suffix) => file.endsWith(suffix))) {
    failures.push(`${displayPath}: JSX test files are not allowed`);
    continue;
  }

  const source = readFileSync(file, "utf8");
  for (const { label, pattern } of forbiddenPatterns) {
    if (pattern.test(source)) failures.push(`${displayPath}: ${label}`);
  }
}

if (failures.length > 0) {
  console.error("Dashboard test policy violations:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
