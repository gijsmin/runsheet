/// <reference types="node" />

import { readdirSync, readFileSync } from "node:fs";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const siteComponentsDir = fileURLToPath(new URL(".", import.meta.url));

const tagName = (name: ts.JsxTagNameExpression): string | undefined => {
  if (ts.isIdentifier(name)) return name.text;
  if (ts.isPropertyAccessExpression(name)) return name.name.text;
  return undefined;
};

const attributeName = (name: ts.JsxAttributeName): string | undefined =>
  ts.isIdentifier(name) ? name.text : undefined;

const renderPropContainsAnchor = (attribute: ts.JsxAttribute): boolean => {
  if (attributeName(attribute.name) !== "render" || !attribute.initializer) {
    return false;
  }

  let found = false;
  const visit = (node: ts.Node) => {
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      tagName(node.tagName) === "a"
    ) {
      found = true;
      return;
    }
    ts.forEachChild(node, visit);
  };

  visit(attribute.initializer);
  return found;
};

const hasNativeButtonFalse = (opening: ts.JsxOpeningLikeElement): boolean => {
  const attribute = opening.attributes.properties.find(
    (property): property is ts.JsxAttribute =>
      ts.isJsxAttribute(property) &&
      attributeName(property.name) === "nativeButton",
  );

  return (
    attribute?.initializer !== undefined &&
    ts.isJsxExpression(attribute.initializer) &&
    attribute.initializer.expression?.kind === ts.SyntaxKind.FalseKeyword
  );
};

describe("site Button rendering", () => {
  it("marks anchor-rendered UI Buttons as non-native buttons", () => {
    const failures: string[] = [];

    for (const filename of readdirSync(siteComponentsDir)) {
      if (!filename.endsWith(".tsx")) continue;
      const path = `${siteComponentsDir}${filename}`;
      const sourceText = readFileSync(path, "utf8");
      const source = ts.createSourceFile(
        path,
        sourceText,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );

      const visit = (node: ts.Node) => {
        if (
          (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
          tagName(node.tagName) === "Button"
        ) {
          const rendersAnchor = node.attributes.properties.some(
            (property) =>
              ts.isJsxAttribute(property) && renderPropContainsAnchor(property),
          );
          if (rendersAnchor && !hasNativeButtonFalse(node)) {
            const { line } = source.getLineAndCharacterOfPosition(
              node.getStart(source),
            );
            failures.push(`${relative(process.cwd(), path)}:${line + 1}`);
          }
        }
        ts.forEachChild(node, visit);
      };

      visit(source);
    }

    expect(failures).toEqual([]);
  });
});
