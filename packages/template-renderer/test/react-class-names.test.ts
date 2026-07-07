import { readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, it } from "vitest";

const reactDir = new URL("../src/react/", import.meta.url).pathname;

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path);
    if (!entry.name.endsWith(".test.tsx") && extname(entry.name) === ".tsx") {
      return [path];
    }
    return [];
  });

const arbitraryClassPattern =
  /(?:^|\s|")-?(?:aspect|bg|border|gap|leading|m|mb|mt|mx|my|max-w|min|p|pb|pl|pr|pt|px|py|rounded|shadow|size|text|w|font)-\[[^\]]+\]|\[[^\]]+:[^\]]+\]/g;

const templateUtilityPattern =
  /(?:^|\s|")\S*(?:tpl|template)-\S*|(?:^|\s|")\S*-\S*(?:tpl|template)\S*/g;

describe("renderer class names", () => {
  it("uses named Tailwind utilities instead of arbitrary class values", () => {
    const matches = files(reactDir).flatMap((file) => {
      const text = readFileSync(file, "utf8");
      return [...text.matchAll(arbitraryClassPattern)].map(
        (match) => `${file.replace(reactDir, "")}: ${match[0].trim()}`,
      );
    });

    expect(matches).toEqual([]);
  });

  it("reuses existing design-system utility names", () => {
    const matches = files(reactDir).flatMap((file) => {
      const text = readFileSync(file, "utf8");
      return [...text.matchAll(templateUtilityPattern)].map(
        (match) => `${file.replace(reactDir, "")}: ${match[0].trim()}`,
      );
    });

    expect(matches).toEqual([]);
  });
});
