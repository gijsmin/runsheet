import type { Repositories } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import {
  recordPartnerContactCreated,
  recordPartnerContactUpdated,
  recordPartnerUpdated,
} from "./activity";

type CapturedRow = {
  type: string;
  targetType: string;
  targetId: string;
  summary?: string;
  metadata?: Record<string, unknown>;
};

// recordActivity runs assertSafeActivityMetadata (key-name denylist) before
// insert, so a captured row also proves the metadata passed that check.
const makeRepos = (sink: CapturedRow[]): Repositories =>
  ({
    activityLog: {
      insert: (row: CapturedRow) => {
        sink.push(row);
        return Promise.resolve();
      },
    },
  }) as unknown as Repositories;

describe("partner activity wrappers", () => {
  it("records partner.updated with a bounded type delta and changed-free-text markers only", async () => {
    const sink: CapturedRow[] = [];
    await recordPartnerUpdated(makeRepos(sink), {
      workspaceId: "ws1",
      actorUserId: "u1",
      partnerId: "p1",
      partnerName: "Acme Agency",
      typeChange: { from: "agency", to: "supplier" },
      changedFields: ["name", "website", "notes"],
    });

    const row = sink[0];
    expect(row?.type).toBe("partner.updated");
    expect(row?.targetType).toBe("partner");
    expect(row?.targetId).toBe("p1");
    expect(row?.metadata).toEqual({
      type: { from: "agency", to: "supplier" },
      name: { changed: true },
      website: { changed: true },
      notes: { changed: true },
    });
  });

  it("records partner_contact.created with only the contact id in metadata", async () => {
    const sink: CapturedRow[] = [];
    await recordPartnerContactCreated(makeRepos(sink), {
      workspaceId: "ws1",
      actorUserId: "u1",
      partnerId: "p1",
      partnerName: "Acme Agency",
      contactId: "c1",
    });

    expect(sink[0]?.type).toBe("partner_contact.created");
    expect(sink[0]?.targetType).toBe("partner");
    expect(sink[0]?.targetId).toBe("p1");
    expect(sink[0]?.metadata).toEqual({ contactId: "c1" });
  });

  it("records partner_contact.updated with status/primary deltas and changed markers, never raw PII", async () => {
    const sink: CapturedRow[] = [];
    await recordPartnerContactUpdated(makeRepos(sink), {
      workspaceId: "ws1",
      actorUserId: "u1",
      partnerId: "p1",
      partnerName: "Acme Agency",
      contactId: "c1",
      statusChange: { from: "archived", to: "active" },
      primaryChange: { from: false, to: true },
      changedFields: ["email", "phone", "firstName"],
    });

    expect(sink[0]?.metadata).toEqual({
      contactId: "c1",
      status: { from: "archived", to: "active" },
      isPrimary: { from: false, to: true },
      email: { changed: true },
      phone: { changed: true },
      firstName: { changed: true },
    });
    // No metadata value is a raw free-text/PII string: free-text fields carry
    // only `{ changed: true }`. The wrapper never receives raw values.
    const serialized = JSON.stringify(sink[0]?.metadata);
    expect(serialized).not.toMatch(/@/);
  });
});
