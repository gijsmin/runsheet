import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import {
  describeRepository,
  type RepositoryTestContext,
} from "../../test/helpers/repository-db";
import { createRepositories } from "../index";

const createWorkspace = (ctx: RepositoryTestContext, slug: string) =>
  ctx.repos.workspaces.create({ name: `Workspace ${slug}`, slug });

describeRepository("event slug repository helpers", (ctx) => {
  it("createIfSlugAvailable inserts when free and returns null on conflict without aborting the transaction", async () => {
    const workspace = await createWorkspace(ctx, `ws-${randomUUID()}`);

    const created = await ctx.repos.events.createIfSlugAvailable({
      workspaceId: workspace.id,
      name: "Launch Party",
      timezone: "UTC",
      slug: "launch-party",
    });
    expect(created).not.toBeNull();
    expect(created?.slug).toBe("launch-party");

    const result = await ctx.db.transaction(async (tx) => {
      const repos = createRepositories(tx);
      const conflicted = await repos.events.createIfSlugAvailable({
        workspaceId: workspace.id,
        name: "Launch Party Two",
        timezone: "UTC",
        slug: "launch-party",
      });
      const fallback = await repos.events.createIfSlugAvailable({
        workspaceId: workspace.id,
        name: "Launch Party Two",
        timezone: "UTC",
        slug: "launch-party-2",
      });
      return { conflicted, fallback };
    });

    expect(result.conflicted).toBeNull();
    expect(result.fallback).not.toBeNull();
    expect(result.fallback?.slug).toBe("launch-party-2");
  });

  it("createIfSlugAvailable allows the same slug across different workspaces", async () => {
    const [workspaceA, workspaceB] = await Promise.all([
      createWorkspace(ctx, `ws-a-${randomUUID()}`),
      createWorkspace(ctx, `ws-b-${randomUUID()}`),
    ]);

    const inA = await ctx.repos.events.createIfSlugAvailable({
      workspaceId: workspaceA.id,
      name: "Summit",
      timezone: "UTC",
      slug: "summit",
    });
    const inB = await ctx.repos.events.createIfSlugAvailable({
      workspaceId: workspaceB.id,
      name: "Summit",
      timezone: "UTC",
      slug: "summit",
    });

    expect(inA).not.toBeNull();
    expect(inB).not.toBeNull();
  });

  it("findNonDeletedByWorkspaceAndSlug returns matches by slug, scoped to the workspace, excluding soft-deleted (any status)", async () => {
    const [workspaceA, workspaceB] = await Promise.all([
      createWorkspace(ctx, `ws-a-${randomUUID()}`),
      createWorkspace(ctx, `ws-b-${randomUUID()}`),
    ]);

    const active = await ctx.repos.events.createIfSlugAvailable({
      workspaceId: workspaceA.id,
      name: "Conference",
      timezone: "UTC",
      slug: "conference",
    });
    if (!active) throw new Error("expected active event to be created");

    await ctx.repos.events.createIfSlugAvailable({
      workspaceId: workspaceB.id,
      name: "Conference",
      timezone: "UTC",
      slug: "conference",
    });

    const found = await ctx.repos.events.findNonDeletedByWorkspaceAndSlug({
      workspaceId: workspaceA.id,
      slug: "conference",
    });
    expect(found?.id).toBe(active.id);

    await ctx.repos.events.setStatus({ id: active.id, status: "archived" });
    const foundArchived =
      await ctx.repos.events.findNonDeletedByWorkspaceAndSlug({
        workspaceId: workspaceA.id,
        slug: "conference",
      });
    expect(foundArchived?.id).toBe(active.id);

    await ctx.repos.events.setDeletedAt({
      id: active.id,
      deletedAt: new Date(),
    });
    const foundAfterDelete =
      await ctx.repos.events.findNonDeletedByWorkspaceAndSlug({
        workspaceId: workspaceA.id,
        slug: "conference",
      });
    expect(foundAfterDelete).toBeNull();

    const missing = await ctx.repos.events.findNonDeletedByWorkspaceAndSlug({
      workspaceId: workspaceA.id,
      slug: "does-not-exist",
    });
    expect(missing).toBeNull();
  });

  it("existsByWorkspaceAndSlug counts all rows incl. soft-deleted and honors excludeEventId", async () => {
    const [workspaceA, workspaceB] = await Promise.all([
      createWorkspace(ctx, `ws-a-${randomUUID()}`),
      createWorkspace(ctx, `ws-b-${randomUUID()}`),
    ]);

    const event = await ctx.repos.events.createIfSlugAvailable({
      workspaceId: workspaceA.id,
      name: "Workshop",
      timezone: "UTC",
      slug: "workshop",
    });
    if (!event) throw new Error("expected event to be created");

    await expect(
      ctx.repos.events.existsByWorkspaceAndSlug({
        workspaceId: workspaceA.id,
        slug: "workshop",
      }),
    ).resolves.toBe(true);

    await expect(
      ctx.repos.events.existsByWorkspaceAndSlug({
        workspaceId: workspaceB.id,
        slug: "workshop",
      }),
    ).resolves.toBe(false);

    await expect(
      ctx.repos.events.existsByWorkspaceAndSlug({
        workspaceId: workspaceA.id,
        slug: "workshop",
        excludeEventId: event.id,
      }),
    ).resolves.toBe(false);

    await ctx.repos.events.setDeletedAt({
      id: event.id,
      deletedAt: new Date(),
    });
    await expect(
      ctx.repos.events.existsByWorkspaceAndSlug({
        workspaceId: workspaceA.id,
        slug: "workshop",
      }),
    ).resolves.toBe(true);

    await expect(
      ctx.repos.events.existsByWorkspaceAndSlug({
        workspaceId: workspaceA.id,
        slug: "nope",
      }),
    ).resolves.toBe(false);
  });
});
