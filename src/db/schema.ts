import { sql } from "drizzle-orm";
import {
  pgTable,
  pgPolicy,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  date,
  index,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

const uid = () => uuid("id").defaultRandom().primaryKey();
const created = () =>
  timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull();
const updated = () =>
  timestamp("updated_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull();
const owner = () =>
  uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" });
const list = (name: string) =>
  text(name)
    .array()
    .notNull()
    .default(sql`ARRAY[]::text[]`);
const policy = (column: AnyPgColumn) => {
  const condition = sql`${column} = nullif(current_setting('app.creator_id', true), '')::uuid`;
  return pgPolicy("private_workspace", {
    as: "permissive",
    for: "all",
    to: "public",
    using: condition,
    withCheck: condition,
  });
};

export const profiles = pgTable(
  "profiles",
  {
    id: uid(),
    name: text("name").notNull(),
    email: text("email").unique(),
    bio: text("bio").notNull().default(""),
    avatar: text("avatar").notNull().default(""),
    isDemo: boolean("is_demo").notNull().default(false),
    provider: text("provider").notNull().default("local"),
    role: text("role").notNull().default("user"),
    status: text("status").notNull().default("active"),
    // Plan tier: 'free' | 'starter' | 'pro'
    plan: text("plan").notNull().default("free"),
    planStatus: text("plan_status").notNull().default("active"),
    planRenewsAt: timestamp("plan_renews_at", {
      withTimezone: true,
      mode: "string",
    }),
    razorpayCustomerId: text("razorpay_customer_id"),
    razorpaySubscriptionId: text("razorpay_subscription_id"),
    createdAt: created(),
  },
  (t) => [policy(t.id)],
).enableRLS();
export const credentials = pgTable("user_credentials", {
  userId: owner().primaryKey(),
  passwordHash: text("password_hash").notNull(),
}).enableRLS();
export const sessions = pgTable(
  "user_sessions",
  {
    token: text("token_digest").primaryKey(),
    userId: owner(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("session_owner").on(t.userId)],
).enableRLS();
export const authLimits = pgTable("auth_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(1),
  since: timestamp("since", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();
export const settings = pgTable(
  "user_settings",
  {
    userId: owner().primaryKey(),
    theme: text("theme").notNull().default("dark"),
    platforms: list("platforms"),
    workspaceName: text("workspace_name").notNull().default("My workspace"),
    readAt: timestamp("read_at", { withTimezone: true, mode: "string" }),
  },
  (t) => [policy(t.userId)],
).enableRLS();
export const ideas = pgTable(
  "content_ideas",
  {
    id: uid(),
    userId: owner(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    platform: text("platform").notNull(),
    category: text("category").notNull().default(""),
    tags: list("tags"),
    cover: text("cover").notNull().default(""),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [
    policy(t.userId),
    index("ideas_owner_updated").on(t.userId, t.updatedAt),
  ],
).enableRLS();
export const posts = pgTable(
  "content_posts",
  {
    contentId: uuid("content_id")
      .primaryKey()
      .references(() => ideas.id, { onDelete: "cascade" }),
    userId: owner(),
    status: text("status").notNull().default("Idea"),
    publishDate: date("publish_date"),
    publishTime: text("publish_time").notNull().default("10:00"),
  },
  (t) => [
    policy(t.userId),
    index("posts_schedule").on(t.userId, t.publishDate),
  ],
).enableRLS();
export const scripts = pgTable(
  "scripts",
  {
    id: uid(),
    userId: owner(),
    title: text("title").notNull(),
    folder: text("folder").notNull().default("Unfiled"),
    hook: text("hook").notNull().default(""),
    intro: text("intro").notNull().default(""),
    body: text("body").notNull().default(""),
    conclusion: text("conclusion").notNull().default(""),
    isTemplate: boolean("is_template").notNull().default(false),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [policy(t.userId), index("scripts_owner").on(t.userId)],
).enableRLS();
export const collections = pgTable(
  "hashtag_collections",
  {
    id: uid(),
    userId: owner(),
    title: text("title").notNull(),
    category: text("category").notNull().default("General"),
    tags: list("tags"),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [policy(t.userId), index("collections_owner").on(t.userId)],
).enableRLS();
export const assets = pgTable(
  "media_assets",
  {
    id: uid(),
    userId: owner(),
    name: text("name").notNull(),
    folder: text("folder").notNull().default("Uploads"),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    data: text("data").notNull(),
    createdAt: created(),
  },
  (t) => [policy(t.userId), index("assets_owner").on(t.userId)],
).enableRLS();
export const analytics = pgTable(
  "analytics",
  {
    id: uid(),
    userId: owner(),
    contentId: uuid("content_id").references(() => ideas.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    platform: text("platform").notNull(),
    date: date("date").notNull(),
    views: integer("views").notNull().default(0),
    likes: integer("likes").notNull().default(0),
    comments: integer("comments").notNull().default(0),
    followers: integer("followers").notNull().default(0),
    createdAt: created(),
  },
  (t) => [policy(t.userId), index("analytics_owner_date").on(t.userId, t.date)],
).enableRLS();
export const activities = pgTable(
  "recent_activities",
  {
    id: uid(),
    userId: owner(),
    entity: text("entity").notNull(),
    title: text("title").notNull(),
    detail: text("detail").notNull(),
    entityId: uuid("entity_id"),
    createdAt: created(),
  },
  (t) => [
    policy(t.userId),
    index("activities_owner_created").on(t.userId, t.createdAt),
  ],
).enableRLS();

// Server-only business, billing, support, release, and admin tables (no member grants).
export const paymentEvents = pgTable(
  "payment_events",
  {
    id: uid(),
    eventId: text("event_id").notNull().unique(),
    provider: text("provider").notNull().default("razorpay"),
    eventType: text("event_type").notNull(),
    subscriptionId: text("subscription_id"),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull().default("processed"),
    payloadSummary: text("payload_summary").notNull().default(""),
    createdAt: created(),
  },
  (t) => [index("payment_events_sub").on(t.subscriptionId)],
).enableRLS();

export const supportRequests = pgTable(
  "support_requests",
  {
    id: uid(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    status: text("status").notNull().default("open"),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: created(),
  },
  (t) => [index("support_status_created").on(t.status, t.createdAt)],
).enableRLS();

export const appReleases = pgTable(
  "app_releases",
  {
    id: uid(),
    platform: text("platform").notNull(),
    version: text("version").notNull(),
    status: text("status").notNull().default("Coming soon"),
    fileType: text("file_type").notNull(),
    fileSize: text("file_size"),
    sha256: text("sha256"),
    downloadUrl: text("download_url"),
    notes: text("notes").notNull().default(""),
    releasedAt: timestamp("released_at", { withTimezone: true, mode: "string" }),
    createdAt: created(),
  },
  (t) => [index("releases_platform").on(t.platform)],
).enableRLS();

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uid(),
    actorId: uuid("actor_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    actorEmail: text("actor_email").notNull().default(""),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    detail: text("detail").notNull().default(""),
    createdAt: created(),
  },
  (t) => [index("audit_created").on(t.createdAt)],
).enableRLS();

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    tokenDigest: text("token_digest").primaryKey(),
    userId: owner(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: created(),
  },
  (t) => [
    index("password_reset_owner").on(t.userId),
    index("password_reset_expires").on(t.expiresAt),
  ],
).enableRLS();
