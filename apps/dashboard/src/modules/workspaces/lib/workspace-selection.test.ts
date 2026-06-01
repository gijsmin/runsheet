import { describe, expect, it } from "vitest";
import {
  getDefaultWorkspaceSlug,
  sortWorkspaceMemberships,
  splitWorkspaceMemberships,
} from "@/modules/workspaces/lib/workspace-selection";

const membership = ({
  id,
  name,
  slug,
  deactivatedAt = null,
  roleKey = "owner",
}: {
  id: string;
  name: string;
  slug: string;
  deactivatedAt?: string | null;
  roleKey?: string | null;
}) => ({
  id,
  workspace: { id: `workspace-${id}`, name, slug, deactivatedAt },
  role: { key: roleKey, name: roleKey === "owner" ? "Owner" : "Member" },
});

describe("workspace selection helpers", () => {
  it("uses a valid last workspace slug as the default selection", () => {
    const memberships = [
      membership({ id: "1", name: "Northstar Studio", slug: "northstar" }),
      membership({ id: "2", name: "Acme Events", slug: "acme" }),
    ];

    expect(
      getDefaultWorkspaceSlug({
        memberships,
        lastWorkspaceSlug: "northstar",
      }),
    ).toBe("northstar");
  });

  it("falls back to the first sorted membership when the last slug is invalid", () => {
    const memberships = [
      membership({ id: "1", name: "Northstar Studio", slug: "northstar" }),
      membership({ id: "2", name: "Acme Events", slug: "acme" }),
    ];

    expect(
      getDefaultWorkspaceSlug({
        memberships,
        lastWorkspaceSlug: "missing",
      }),
    ).toBe("acme");
  });

  it("returns null when there are no memberships", () => {
    expect(
      getDefaultWorkspaceSlug({
        memberships: [],
        lastWorkspaceSlug: "acme",
      }),
    ).toBeNull();
  });

  it("ignores deactivated workspaces for default selection", () => {
    const memberships = [
      membership({
        id: "1",
        name: "Closed",
        slug: "closed",
        deactivatedAt: "2026-05-19T12:00:00.000Z",
      }),
      membership({ id: "2", name: "Active", slug: "active" }),
    ];

    expect(
      getDefaultWorkspaceSlug({
        memberships,
        lastWorkspaceSlug: "closed",
      }),
    ).toBe("active");
  });

  it("separates closed workspaces only for Owner memberships", () => {
    const memberships = [
      membership({ id: "1", name: "Active", slug: "active" }),
      membership({
        id: "2",
        name: "Closed Owner",
        slug: "closed-owner",
        deactivatedAt: "2026-05-19T12:00:00.000Z",
      }),
      membership({
        id: "3",
        name: "Closed Member",
        slug: "closed-member",
        deactivatedAt: "2026-05-19T12:00:00.000Z",
        roleKey: "viewer",
      }),
    ];

    const split = splitWorkspaceMemberships(memberships);
    expect(split.activeMemberships.map((m) => m.id)).toEqual(["1"]);
    expect(split.closedOwnerMemberships.map((m) => m.id)).toEqual(["2"]);
  });

  it("sorts memberships by workspace name, slug, then membership id", () => {
    const memberships = [
      membership({ id: "3", name: "Bravo", slug: "bravo-b" }),
      membership({ id: "2", name: "Acme", slug: "acme-b" }),
      membership({ id: "1", name: "Acme", slug: "acme-a" }),
    ];

    expect(sortWorkspaceMemberships(memberships).map((m) => m.id)).toEqual([
      "1",
      "2",
      "3",
    ]);
  });
});
