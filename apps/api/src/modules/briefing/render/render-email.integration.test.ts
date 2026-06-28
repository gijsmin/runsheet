import { templates } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { parseTemplateDocument } from "@runsheet/validation";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import { beforeEach, expect, it } from "vitest";
import type { StorageProvider } from "@/core/storage/storage.types";
import { renderAttendeeEmailTemplate } from "./render-email";

// The fixture document has no media, so the storage provider is never exercised.
const stubStorage = {
  downloadTtlSeconds: 300,
  createPresignedGetUrl: async () => "",
} as unknown as StorageProvider;

const emailDoc = parseTemplateDocument({
  type: "doc",
  version: 1,
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hello " },
        { type: "variable", attrs: { scope: "attendee", key: "firstName" } },
      ],
    },
    {
      type: "email_button",
      attrs: { label: "Confirm attendance", style: "primary" },
    },
  ],
});

describeWithTestApp(
  "renderAttendeeEmailTemplate (attendee email output)",
  (getTestApp) => {
    let testApp: TestApp;

    beforeEach(async () => {
      testApp = getTestApp();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
    });

    const seedAttendee = (f: AttendeeFixture) =>
      testApp.repos.attendees.create({
        workspaceId: f.workspaceId,
        eventId: f.eventId,
        guestlistId: f.crewGuestlist.id,
        displayNumber: 1,
        name: "Ada Lovelace",
        status: "approved",
        source: "internal",
        createdBy: f.owner.id,
        updatedBy: f.owner.id,
      });

    const insertEmailTemplate = async (f: AttendeeFixture) => {
      const [tpl] = await testApp
        .getDb()
        .insert(templates)
        .values({
          workspaceId: f.workspaceId,
          eventId: f.eventId,
          type: "attendee_email",
          name: "Welcome email",
          subject: "Hi {{ attendee.firstName }}",
          content: emailDoc,
        })
        .returning();
      if (!tpl) throw new Error("failed to seed attendee_email template");
      return tpl;
    };

    it("renders subject + body variables and injects the action URL (HTML + text)", async () => {
      const f = await seedAttendeeFixture(testApp);
      const tpl = await insertEmailTemplate(f);
      const attendee = await seedAttendee(f);

      const result = await renderAttendeeEmailTemplate(
        { repos: testApp.repos, storage: stubStorage },
        {
          template: tpl,
          attendee,
          actionUrls: { email_button: "https://ext.example.com/b/KEY123" },
        },
      );

      expect(result.status).toBe("ok");
      if (result.status === "ok") {
        expect(result.subject).toBe("Hi Ada");
        expect(result.html).toContain("Hello Ada");
        expect(result.html).toContain(
          'href="https://ext.example.com/b/KEY123"',
        );
        expect(result.text).toContain(
          "Confirm attendance: https://ext.example.com/b/KEY123",
        );
      }
    });

    it("fails with missing_action_url when no action URL is supplied", async () => {
      const f = await seedAttendeeFixture(testApp);
      const tpl = await insertEmailTemplate(f);
      const attendee = await seedAttendee(f);

      const result = await renderAttendeeEmailTemplate(
        { repos: testApp.repos, storage: stubStorage },
        { template: tpl, attendee, actionUrls: {} },
      );

      expect(result.status).toBe("missing_action_url");
    });
  },
);
