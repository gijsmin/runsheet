import { randomUUID } from "node:crypto";
import { TEST_FIXTURE_PASSWORD } from "@/modules/auth/helpers/password";

export interface RegisteredFixture {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export const buildRegisterInput = (
  overrides?: Partial<RegisteredFixture>,
): RegisteredFixture => ({
  email: `test-${randomUUID()}@example.com`,
  password: TEST_FIXTURE_PASSWORD,
  firstName: "Test",
  lastName: "User",
  ...overrides,
});
