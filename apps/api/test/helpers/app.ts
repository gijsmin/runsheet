import type { BillingStripeClient } from "@runsheet/billing/stripe-client";
import type { Db, Repositories } from "@runsheet/database";
import type { PubSubPublisher } from "@runsheet/pubsub";
import { afterAll, beforeAll, describe } from "vitest";
import { createAppContext } from "@/app/app-context";
import { buildApp } from "@/app/build-app";
import type { StorageProvider } from "@/core/storage/storage.types";
import { getTestDatabaseUrl, runTestMigrations } from "./db";

export interface TestApp {
  app: Awaited<ReturnType<typeof buildApp>>;
  getDb: () => Db;
  repos: Repositories;
  closeDb: () => Promise<void>;
  close: () => Promise<void>;
}

type TestAppOptions = {
  storage?: StorageProvider;
  billingStripe?: BillingStripeClient;
  pubsub?: PubSubPublisher;
};

/**
 * Boots a real Fastify app against TEST_DATABASE_URL. Caller is responsible
 * for `await close()` after the test.
 */
const withTestApp = async (options: TestAppOptions = {}): Promise<TestApp> => {
  if (!getTestDatabaseUrl())
    throw new Error("withTestApp requires TEST_DATABASE_URL");

  const appContext = createAppContext({
    ...(options.storage ? { storage: options.storage } : {}),
    ...(options.billingStripe ? { billingStripe: options.billingStripe } : {}),
    ...(options.pubsub ? { pubsub: options.pubsub } : {}),
  });
  const app = await buildApp(appContext);
  return {
    app,
    getDb: appContext.db.getDb,
    repos: appContext.repos,
    closeDb: appContext.db.closeDb,
    close: async () => {
      await app.close();
      await appContext.db.closeDb();
    },
  };
};

export type GetTestApp = () => TestApp;

/** Describes a TEST_DATABASE_URL-backed Fastify app suite with migrations and automatic teardown. */
export const describeWithTestApp = (
  name: string,
  fn: (getTestApp: GetTestApp) => void,
  options: {
    createStorage?: () => StorageProvider;
    createBillingStripe?: () => BillingStripeClient;
    createPubSub?: () => PubSubPublisher;
  } = {},
): void => {
  let testApp: TestApp | undefined;
  const getTestApp = () => {
    if (!testApp) throw new Error("Test app is not initialized");
    return testApp;
  };

  describe.skipIf(!getTestDatabaseUrl())(name, () => {
    beforeAll(async () => {
      const url = getTestDatabaseUrl();
      if (!url) return;
      await runTestMigrations(url);
      testApp = await withTestApp({
        ...(options.createStorage ? { storage: options.createStorage() } : {}),
        ...(options.createBillingStripe
          ? { billingStripe: options.createBillingStripe() }
          : {}),
        ...(options.createPubSub ? { pubsub: options.createPubSub() } : {}),
      });
    });

    afterAll(async () => {
      await testApp?.close();
    });

    fn(getTestApp);
  });
};
