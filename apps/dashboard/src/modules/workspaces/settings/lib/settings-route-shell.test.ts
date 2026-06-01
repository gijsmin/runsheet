import { describe, expect, it } from "vitest";
import { getSettingsBreadcrumbs } from "@/modules/workspaces/settings/lib/settings-route-shell";

describe("settings route shell", () => {
  it("keeps settings breadcrumbs capped to settings plus current page", () => {
    expect(
      getSettingsBreadcrumbs("workspace").map((crumb) => crumb.label),
    ).toEqual(["Settings"]);
    expect(
      getSettingsBreadcrumbs("billing").map((crumb) => crumb.label),
    ).toEqual(["Settings", "Billing & plan"]);
    expect(
      getSettingsBreadcrumbs("pricing").map((crumb) => crumb.label),
    ).toEqual(["Billing & plan", "Plans & pricing"]);
    expect(getSettingsBreadcrumbs("roles").map((crumb) => crumb.label)).toEqual(
      ["Settings", "Roles & permissions"],
    );
  });
});
