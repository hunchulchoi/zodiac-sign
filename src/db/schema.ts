import {
  boolean,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const auditColumns = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};

export const cardStatus = pgEnum("card_status", ["PROCESSING", "READY", "FAILED"]);
export const couponStatus = pgEnum("coupon_status", ["ISSUED", "REDEEMED"]);

export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 100 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    isActive: boolean("is_active").default(false).notNull(),
    zodiacContent: jsonb("zodiac_content").$type<unknown>().notNull(),
    ...auditColumns,
  },
  (table) => [uniqueIndex("events_slug_unique").on(table.slug), index("events_active_idx").on(table.isActive)],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    identityKey: varchar("identity_key", { length: 128 }).notNull(),
    provider: varchar("provider", { length: 32 }).notNull(),
    ...auditColumns,
  },
  (table) => [uniqueIndex("users_identity_key_unique").on(table.identityKey)],
);

export const participations = pgTable(
  "participations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    sign: varchar("sign", { length: 24 }).notNull(),
    wish: varchar("wish", { length: 40 }).notNull(),
    spot: varchar("spot", { length: 100 }),
    status: varchar("status", { length: 24 }).default("COMPLETED").notNull(),
    ...auditColumns,
  },
  (table) => [
    uniqueIndex("participations_event_user_unique").on(table.eventId, table.userId),
    index("participations_event_sign_idx").on(table.eventId, table.sign),
  ],
);

export const eventPageViews = pgTable(
  "event_page_views",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    sign: varchar("sign", { length: 24 }),
    spot: varchar("spot", { length: 100 }),
    viewedAt: timestamp("viewed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("event_page_views_event_viewed_idx").on(table.eventId, table.viewedAt)],
);

export const consents = pgTable(
  "consents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    participationId: uuid("participation_id").notNull().references(() => participations.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 32 }).notNull(),
    granted: boolean("granted").notNull(),
    version: varchar("version", { length: 32 }).notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
    ...auditColumns,
  },
  (table) => [uniqueIndex("consents_participation_type_unique").on(table.participationId, table.type)],
);

export const resultCards = pgTable(
  "result_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    participationId: uuid("participation_id").notNull().references(() => participations.id, { onDelete: "cascade" }),
    objectKey: varchar("object_key", { length: 512 }),
    claimToken: varchar("claim_token", { length: 64 }).default("").notNull(),
    status: cardStatus("status").default("PROCESSING").notNull(),
    errorMessage: text("error_message"),
    ...auditColumns,
  },
  (table) => [uniqueIndex("result_cards_participation_unique").on(table.participationId)],
);

export const coupons = pgTable(
  "coupons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    participationId: uuid("participation_id").notNull().references(() => participations.id, { onDelete: "cascade" }),
    code: varchar("code", { length: 32 }).notNull(),
    status: couponStatus("status").default("ISSUED").notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow().notNull(),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
    ...auditColumns,
  },
  (table) => [
    uniqueIndex("coupons_participation_unique").on(table.participationId),
    uniqueIndex("coupons_code_unique").on(table.code),
    index("coupons_status_idx").on(table.status),
  ],
);

export const stores = pgTable(
  "stores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 100 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    pinHash: varchar("pin_hash", { length: 255 }).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    ...auditColumns,
  },
  (table) => [uniqueIndex("stores_slug_unique").on(table.slug)],
);

export const redemptions = pgTable(
  "redemptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    couponId: uuid("coupon_id").notNull().references(() => coupons.id, { onDelete: "cascade" }),
    storeId: uuid("store_id").notNull().references(() => stores.id),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }).defaultNow().notNull(),
    ...auditColumns,
  },
  (table) => [
    uniqueIndex("redemptions_coupon_unique").on(table.couponId),
    index("redemptions_store_redeemed_idx").on(table.storeId, table.redeemedAt),
  ],
);

export const adminUsers = pgTable(
  "admin_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 320 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    ...auditColumns,
  },
  (table) => [uniqueIndex("admin_users_email_unique").on(table.email)],
);
