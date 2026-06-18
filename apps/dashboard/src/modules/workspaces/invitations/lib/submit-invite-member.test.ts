import type { TranslationKey } from "@runsheet/i18n";
import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import { submitInviteMember } from "@/modules/workspaces/invitations/lib/submit-invite-member";

const translateKey = (key: TranslationKey) => key;
const workspaceRoleId = "00000000-0000-4000-8000-000000000001";
const eventId = "00000000-0000-4000-8000-000000000002";
const eventRoleId = "00000000-0000-4000-8000-000000000003";
const eventId2 = "00000000-0000-4000-8000-000000000004";
const eventRoleId2 = "00000000-0000-4000-8000-000000000005";

describe("submitInviteMember", () => {
  it("returns a form error and skips the mutation when input is invalid", async () => {
    const errors: unknown[] = [];
    const submitted: unknown[] = [];

    await submitInviteMember({
      email: "not-an-email",
      roleId: workspaceRoleId,
      draft: [],
      allEvents: false,
      inviteWorkspaceMember: async (input) => {
        submitted.push(input);
      },
      onError: (error) => errors.push(error),
      onPlanLimitError: (error) => errors.push(error),
      onSuccess: () => submitted.push("success"),
      translateKey,
    });

    expect(submitted).toEqual([]);
    expect(errors).toEqual([
      { level: "form", message: "members.invite.errors.invalid" },
    ]);
  });

  it("submits the validated invite payload and calls success", async () => {
    const submitted: unknown[] = [];

    await submitInviteMember({
      email: "ada@example.com",
      roleId: workspaceRoleId,
      draft: [
        { eventId, roleId: eventRoleId },
        { eventId, roleId: eventRoleId },
      ],
      allEvents: false,
      inviteWorkspaceMember: async (input) => {
        submitted.push(input);
      },
      onError: (error) => submitted.push(error),
      onPlanLimitError: (error) => submitted.push(error),
      onSuccess: () => submitted.push("success"),
      translateKey,
    });

    expect(submitted).toEqual([
      {
        email: "ada@example.com",
        roleId: workspaceRoleId,
        eventGrants: [{ eventId, roleId: eventRoleId }],
      },
      "success",
    ]);
  });

  it("falls back to the last draft grant when the error omits the grant identity", async () => {
    const errors: unknown[] = [];

    await submitInviteMember({
      email: "ada@example.com",
      roleId: workspaceRoleId,
      draft: [{ eventId, roleId: eventRoleId }],
      allEvents: false,
      inviteWorkspaceMember: async () => {
        throw new AppError({
          code: "INVALID_INPUT",
          message: "Duplicate event grant",
        });
      },
      onError: (error) => errors.push(error),
      onPlanLimitError: (error) => errors.push(error),
      onSuccess: () => errors.push("success"),
      translateKey,
    });

    expect(errors).toEqual([
      {
        level: "row",
        row: {
          eventId,
          roleId: eventRoleId,
          key: "members.eventAccess.errors.duplicate",
        },
      },
    ]);
  });

  it("places the row error on the grant the backend identifies, not the last draft row", async () => {
    const errors: unknown[] = [];

    await submitInviteMember({
      email: "ada@example.com",
      roleId: workspaceRoleId,
      // The offending grant is the FIRST row; the last row is a different grant.
      draft: [
        { eventId, roleId: eventRoleId },
        { eventId: eventId2, roleId: eventRoleId2 },
      ],
      allEvents: false,
      inviteWorkspaceMember: async () => {
        throw new AppError({
          code: "INVALID_INPUT",
          message: "Event is archived",
          details: { eventId, roleId: eventRoleId },
        });
      },
      onError: (error) => errors.push(error),
      onPlanLimitError: (error) => errors.push(error),
      onSuccess: () => errors.push("success"),
      translateKey,
    });

    expect(errors).toEqual([
      {
        level: "row",
        row: {
          eventId,
          roleId: eventRoleId,
          key: "members.eventAccess.errors.eventArchived",
        },
      },
    ]);
  });
});
