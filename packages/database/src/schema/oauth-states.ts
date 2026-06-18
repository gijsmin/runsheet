import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const oauthStates = pgTable(
  "oauth_states",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: text("provider").notNull(),
    stateHash: varchar("state_hash", { length: 64 }).notNull(),
    nonceHash: varchar("nonce_hash", { length: 64 }).notNull(),
    intent: text("intent").notNull(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    invitationTokenHash: varchar("invitation_token_hash", { length: 24 }),
    redirectPath: text("redirect_path"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("oauth_states_provider_state_hash_unique").on(
      t.provider,
      t.stateHash,
    ),
    index("oauth_states_unconsumed_expiry_idx")
      .on(t.expiresAt)
      .where(sql`${t.consumedAt} IS NULL`),
    index("oauth_states_user_id_idx")
      .on(t.userId)
      .where(sql`${t.userId} IS NOT NULL`),
    check(
      "oauth_states_intent_check",
      sql`${t.intent} IN ('sign_in', 'link', 'invitation_accept')`,
    ),
    check(
      "oauth_states_link_user_check",
      sql`${t.intent} <> 'link' OR ${t.userId} IS NOT NULL`,
    ),
    check(
      "oauth_states_invitation_token_check",
      sql`${t.intent} <> 'invitation_accept' OR ${t.invitationTokenHash} IS NOT NULL`,
    ),
  ],
);

export type OAuthState = typeof oauthStates.$inferSelect;
export type NewOAuthState = typeof oauthStates.$inferInsert;
