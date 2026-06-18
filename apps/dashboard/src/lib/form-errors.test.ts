import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import {
  appErrorToFormError,
  applyAppErrorToForm,
  handleServerFormSubmit,
} from "@/lib/form-errors";

const t = (key: string) => `translated:${key}`;

const createForm = (values: Record<string, unknown>) => {
  const calls: Array<[string, { type: string; message: string }]> = [];
  return {
    calls,
    form: {
      getValues: () => values,
      setError: (name: string, error: { type: string; message: string }) =>
        calls.push([name, error]),
      setFocus: () => undefined,
    },
  };
};

describe("appErrorToFormError", () => {
  it("maps invalid credentials to the shared root alert copy", () => {
    expect(
      appErrorToFormError(
        new AppError({
          code: "INVALID_CREDENTIALS",
          message: "Invalid credentials",
        }),
        t,
      ),
    ).toEqual({
      type: "INVALID_CREDENTIALS",
      title: "translated:auth.login.invalidCredentialsTitle",
      message: "translated:auth.login.invalidCredentialsBody",
      errorCode: "INVALID_CREDENTIALS",
    });
  });

  it("maps an unverified email to the warning-toned sign-in alert", () => {
    expect(
      appErrorToFormError(
        new AppError({
          code: "EMAIL_NOT_VERIFIED",
          message: "Verify your email",
        }),
        t,
      ),
    ).toEqual({
      type: "EMAIL_NOT_VERIFIED",
      title: "translated:auth.login.emailNotVerifiedTitle",
      message: "translated:auth.login.emailNotVerifiedBody",
      alertVariant: "warning",
      errorCode: "EMAIL_NOT_VERIFIED",
    });
  });

  it("maps known field-facing codes to translated messages", () => {
    expect(
      appErrorToFormError(
        new AppError({
          code: "EMAIL_ALREADY_IN_USE",
          message: "Duplicate email",
        }),
        t,
      ).message,
    ).toBe("translated:auth.register.emailAlreadyInUse");
  });
});

describe("applyAppErrorToForm", () => {
  it("sets a field error when the server path targets an allowed field", () => {
    const { calls, form } = createForm({ slug: "" });

    applyAppErrorToForm({
      error: new AppError({
        code: "SLUG_TAKEN",
        message: "Taken",
        path: ["slug"],
      }),
      form,
      t,
    });

    expect(calls).toEqual([
      [
        "slug",
        {
          type: "SLUG_TAKEN",
          message: "translated:workspaces.create.errors.slugTaken",
        },
      ],
    ]);
  });

  it("maps path aliases before setting field errors", () => {
    const { calls, form } = createForm({ fullName: "" });

    applyAppErrorToForm({
      error: new AppError({
        code: "INVALID_INPUT",
        message: "Bad name",
        path: ["firstName"],
      }),
      form,
      t,
    });

    expect(calls[0]?.[0]).toBe("fullName");
  });

  it("falls back to root when there is no allowed path", () => {
    const { calls, form } = createForm({ email: "" });

    applyAppErrorToForm({
      error: new AppError({
        code: "NETWORK_ERROR",
        message: "Offline",
      }),
      form,
      t,
    });

    expect(calls).toEqual([
      [
        "root",
        {
          type: "NETWORK_ERROR",
          message: "translated:errors.generic",
        },
      ],
    ]);
  });

  it("uses field-specific message overrides for path-targeted errors", () => {
    const { calls, form } = createForm({ name: "", slug: "" });

    applyAppErrorToForm({
      error: new AppError({
        code: "INVALID_INPUT",
        message: "Invalid slug",
        path: ["input", "slug"],
      }),
      form,
      t,
      messages: {
        fields: {
          name: { INVALID_INPUT: "workspaceSettings.errors.nameInvalid" },
          slug: {
            INVALID_INPUT: "workspaceSettings.errors.slugInvalid",
            SLUG_RESERVED: "workspaceSettings.errors.slugReserved",
            SLUG_TAKEN: "workspaceSettings.errors.slugTaken",
          },
        },
        fallback: "workspaceSettings.errors.unknown",
      },
    });

    expect(calls).toEqual([
      [
        "slug",
        {
          type: "INVALID_INPUT",
          message: "translated:workspaceSettings.errors.slugInvalid",
        },
      ],
    ]);
  });

  it("uses the fallback message override for root errors", () => {
    const { calls, form } = createForm({ slug: "" });

    applyAppErrorToForm({
      error: new AppError({
        code: "NETWORK_ERROR",
        message: "Offline",
      }),
      form,
      t,
      messages: {
        fields: {
          slug: { SLUG_TAKEN: "workspaceSettings.errors.slugTaken" },
        },
        fallback: "workspaceSettings.errors.unknown",
      },
    });

    expect(calls).toEqual([
      [
        "root",
        {
          type: "NETWORK_ERROR",
          message: "translated:workspaceSettings.errors.unknown",
        },
      ],
    ]);
  });
});

describe("handleServerFormSubmit", () => {
  it("maps thrown AppErrors to field errors", async () => {
    const { calls, form } = createForm({ slug: "" });

    await handleServerFormSubmit({
      values: { slug: "taken" },
      onSubmit: async () => {
        throw new AppError({
          code: "SLUG_TAKEN",
          message: "Taken",
          path: ["slug"],
        });
      },
      form,
      t,
    });

    expect(calls).toEqual([
      [
        "slug",
        {
          type: "SLUG_TAKEN",
          message: "translated:workspaces.create.errors.slugTaken",
        },
      ],
    ]);
  });
});
