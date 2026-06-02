import { describe, expect, it } from "vitest";
import {
  buildPermissionEditorViewModel,
  groupPermissionsForEditor,
  setPermissionGroupInDraft,
  setPermissionInDraft,
  toggleExpandedPermissionCategory,
} from "./permission-draft-editor-model";

const permissions = [
  { key: "event.view", category: "events" },
  { key: "workspace.members.view", category: "members" },
  { key: "future.view", category: "future" },
  { key: "workspace.view", category: "workspace" },
  { key: "event.update", category: "events" },
] as const;

describe("permission draft editor model", () => {
  it("groups known categories in default order and appends future categories in catalog order", () => {
    expect(groupPermissionsForEditor(permissions)).toEqual([
      {
        category: "workspace",
        permissions: [{ key: "workspace.view", category: "workspace" }],
      },
      {
        category: "members",
        permissions: [{ key: "workspace.members.view", category: "members" }],
      },
      {
        category: "events",
        permissions: [
          { key: "event.view", category: "events" },
          { key: "event.update", category: "events" },
        ],
      },
      {
        category: "future",
        permissions: [{ key: "future.view", category: "future" }],
      },
    ]);
  });

  it("toggles expanded categories immutably", () => {
    const expanded = new Set(["workspace"]);

    expect([
      ...toggleExpandedPermissionCategory(expanded, "workspace"),
    ]).toEqual([]);
    expect([...toggleExpandedPermissionCategory(expanded, "events")]).toEqual([
      "workspace",
      "events",
    ]);
    expect([...expanded]).toEqual(["workspace"]);
  });

  it("builds a filtered permission matrix view model", () => {
    const model = buildPermissionEditorViewModel({
      permissions: [
        {
          key: "workspace.view",
          category: "workspace",
          searchText: "view workspace workspace.view",
        },
        {
          key: "workspace.members.invite",
          category: "members",
          searchText: "invite members workspace.members.invite",
        },
        {
          key: "event.update",
          category: "events",
          searchText: "update events event.update",
        },
      ],
      selectedPermissionKeys: new Set([
        "workspace.view",
        "workspace.members.invite",
      ]),
      query: "members",
      filter: "enabled",
    });

    expect(
      model.filteredPermissions.map((permission) => permission.key),
    ).toEqual(["workspace.members.invite"]);
    expect(model.groups).toEqual([
      {
        category: "members",
        permissions: [
          {
            key: "workspace.members.invite",
            category: "members",
            searchText: "invite members workspace.members.invite",
          },
        ],
      },
    ]);
    expect(model.selectedAvailableCount).toBe(2);
  });

  it("updates one draft permission key immutably", () => {
    const draft = new Set(["workspace.view"]);

    expect([...setPermissionInDraft(draft, "event.view", true)]).toEqual([
      "workspace.view",
      "event.view",
    ]);
    expect([...setPermissionInDraft(draft, "workspace.view", false)]).toEqual(
      [],
    );
    expect([...draft]).toEqual(["workspace.view"]);
  });

  it("updates grouped draft permission keys immutably", () => {
    const draft = new Set(["workspace.view", "event.view"]);
    const group = [{ key: "event.view" }, { key: "event.update" }];

    expect([...setPermissionGroupInDraft(draft, group, true)]).toEqual([
      "workspace.view",
      "event.view",
      "event.update",
    ]);
    expect([...setPermissionGroupInDraft(draft, group, false)]).toEqual([
      "workspace.view",
    ]);
    expect([...draft]).toEqual(["workspace.view", "event.view"]);
  });
});
