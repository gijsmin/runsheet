import { describe, expect, it } from "vitest";
import { createWorkspaceFormSchema } from "@/modules/workspaces/lib/create-workspace-form-schema";

const t = (key: string) => key;

describe("createWorkspaceFormSchema", () => {
  it("requires a workspace slug", () => {
    const result = createWorkspaceFormSchema(t).safeParse({
      name: "Brightline Events",
      slug: "",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "workspaces.create.errors.slugRequired",
    );
  });
});
