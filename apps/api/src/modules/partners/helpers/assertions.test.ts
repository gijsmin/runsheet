import { expect, it } from "vitest";
import { assertContactCanBecomePrimary } from "./assertions";

it("rejects archived contacts before they can become primary", () => {
  expect(() =>
    assertContactCanBecomePrimary({ status: "archived" }),
  ).toThrowError("Cannot set an archived contact as primary");
});
