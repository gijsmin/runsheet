import { describeWithTestApp } from "@test/helpers/app";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { expect, it } from "vitest";

const MY_EMAIL_PREFERENCES = /* GraphQL */ `
  query MyEmailPreferences {
    myEmailPreferences {
      emailType
      enabled
      mandatory
      category
    }
  }
`;

const UPDATE_EMAIL_PREFERENCES = /* GraphQL */ `
  mutation UpdateEmailPreferences($input: UpdateEmailPreferencesInput!) {
    updateEmailPreferences(input: $input) {
      emailType
      enabled
      mandatory
      category
    }
  }
`;

describeWithTestApp("email preference GraphQL resolvers", (getTestApp) => {
  it("requires authentication", async () => {
    const body = await postGraphQL({
      app: getTestApp().app,
      query: MY_EMAIL_PREFERENCES,
    });

    expectGraphQLErrorCode(body, "UNAUTHENTICATED");
  });

  it("returns the full catalog with missing rows defaulted to enabled", async () => {
    const { auth } = await registerGraphQLUser(getTestApp().app);

    const body = await postGraphQL<{
      myEmailPreferences: Array<{
        emailType: string;
        enabled: boolean;
        mandatory: boolean;
      }>;
    }>({
      app: getTestApp().app,
      query: MY_EMAIL_PREFERENCES,
      headers: auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.myEmailPreferences).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          emailType: "system.password_changed",
          enabled: true,
          mandatory: true,
        }),
        expect.objectContaining({
          emailType: "system.workspace_deactivated",
          enabled: true,
          mandatory: false,
        }),
      ]),
    );
  });

  it("rejects duplicate, unknown, and mandatory update inputs", async () => {
    const { auth } = await registerGraphQLUser(getTestApp().app);

    for (const preferences of [
      [
        { emailType: "system.workspace_deactivated", enabled: false },
        { emailType: "system.workspace_deactivated", enabled: true },
      ],
      [{ emailType: "system.unknown", enabled: false }],
      [{ emailType: "system.password_changed", enabled: false }],
    ]) {
      const body = await postGraphQL({
        app: getTestApp().app,
        query: UPDATE_EMAIL_PREFERENCES,
        variables: { input: { preferences } },
        headers: auth,
      });
      expectGraphQLErrorCode(body, "INVALID_INPUT");
    }
  });

  it("upserts configurable rows and returns the refreshed catalog", async () => {
    const { auth } = await registerGraphQLUser(getTestApp().app);

    const body = await postGraphQL<{
      updateEmailPreferences: Array<{ emailType: string; enabled: boolean }>;
    }>({
      app: getTestApp().app,
      query: UPDATE_EMAIL_PREFERENCES,
      variables: {
        input: {
          preferences: [
            { emailType: "system.workspace_deactivated", enabled: false },
          ],
        },
      },
      headers: auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.updateEmailPreferences).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          emailType: "system.workspace_deactivated",
          enabled: false,
        }),
      ]),
    );
  });

  it("keeps mandatory rows enabled even when a stray disabled row exists", async () => {
    const { id, auth } = await registerGraphQLUser(getTestApp().app);
    await getTestApp().repos.emailPreferences.upsertOne({
      userId: id,
      emailType: "system.password_changed",
      enabled: false,
    });

    const body = await postGraphQL<{
      myEmailPreferences: Array<{ emailType: string; enabled: boolean }>;
    }>({
      app: getTestApp().app,
      query: MY_EMAIL_PREFERENCES,
      headers: auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.myEmailPreferences).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          emailType: "system.password_changed",
          enabled: true,
        }),
      ]),
    );
  });
});
