import * as s from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { effectiveLimits } from "./plans";
import { owned, ApiError, textValue, validId, type Tx } from "./server";
import { PLATFORMS, STATUSES, dayKey, parseDay } from "./types";

export async function loadWorkspace(id: string) {
  return owned(id, async (tx) => {
    const [profile] = await tx
      .select({
        id: s.profiles.id,
        name: s.profiles.name,
        email: s.profiles.email,
        bio: s.profiles.bio,
        avatar: s.profiles.avatar,
        isDemo: s.profiles.isDemo,
        provider: s.profiles.provider,
        role: s.profiles.role,
        status: s.profiles.status,
        plan: s.profiles.plan,
        planStatus: s.profiles.planStatus,
        planRenewsAt: s.profiles.planRenewsAt,
      })
      .from(s.profiles)
      .where(eq(s.profiles.id, id));
    const [settings] = await tx
      .select()
      .from(s.settings)
      .where(eq(s.settings.userId, id));
    if (!profile || !settings)
      throw new ApiError("Workspace not found. Please sign in.", 401);
    const content = await tx
      .select({
        id: s.ideas.id,
        title: s.ideas.title,
        description: s.ideas.description,
        platform: s.ideas.platform,
        category: s.ideas.category,
        tags: s.ideas.tags,
        cover: s.ideas.cover,
        createdAt: s.ideas.createdAt,
        updatedAt: s.ideas.updatedAt,
        status: s.posts.status,
        publishDate: s.posts.publishDate,
        publishTime: s.posts.publishTime,
      })
      .from(s.ideas)
      .innerJoin(s.posts, eq(s.posts.contentId, s.ideas.id))
      .where(eq(s.ideas.userId, id))
      .orderBy(desc(s.ideas.updatedAt));
    const scripts = await tx
      .select()
      .from(s.scripts)
      .where(eq(s.scripts.userId, id))
      .orderBy(desc(s.scripts.updatedAt));
    const collections = await tx
      .select()
      .from(s.collections)
      .where(eq(s.collections.userId, id))
      .orderBy(desc(s.collections.updatedAt));
    const assets = await tx
      .select({
        id: s.assets.id,
        name: s.assets.name,
        folder: s.assets.folder,
        mime: s.assets.mime,
        size: s.assets.size,
        createdAt: s.assets.createdAt,
      })
      .from(s.assets)
      .where(eq(s.assets.userId, id))
      .orderBy(desc(s.assets.createdAt));
    const analytics = await tx
      .select()
      .from(s.analytics)
      .where(eq(s.analytics.userId, id))
      .orderBy(desc(s.analytics.date), desc(s.analytics.createdAt));
    const activities = await tx
      .select()
      .from(s.activities)
      .where(eq(s.activities.userId, id))
      .orderBy(desc(s.activities.createdAt))
      .limit(40);
    return {
      profile,
      settings,
      content,
      scripts,
      collections,
      assets,
      analytics,
      activities,
    };
  });
}
const tables = {
  content: s.ideas,
  script: s.scripts,
  collection: s.collections,
  asset: s.assets,
  analytics: s.analytics,
};
const labels = {
  content: "Content",
  script: "Script",
  collection: "Collection",
  asset: "Asset",
  analytics: "Performance entry",
};
export async function logActivity(
  tx: Tx,
  userId: string,
  entity: string,
  title: string,
  detail: string,
  entityId?: string,
) {
  await tx
    .insert(s.activities)
    .values({ userId, entity, title, detail, entityId: entityId || null });
}
function pick(v: unknown, options: readonly string[], label: string) {
  if (typeof v !== "string" || !options.includes(v))
    throw new ApiError(`Choose a valid ${label}.`);
  return v;
}
function tags(v: unknown) {
  const arr = Array.isArray(v)
    ? v
    : typeof v === "string"
      ? v.split(/[,\s]+/)
      : [];
  if (arr.length > 60) throw new ApiError("Use up to 60 tags per collection.");
  return [
    ...new Set(
      arr.map((t) => textValue(t, 70).replace(/^#+/, "")).filter(Boolean),
    ),
  ];
}
function dateValue(v: unknown, required = false) {
  if (!v && !required) return null;
  if (
    typeof v !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
    !Number.isFinite(parseDay(v).getTime()) ||
    dayKey(parseDay(v)) !== v
  )
    throw new ApiError("Please choose a valid date.");
  return v;
}
async function checkAsset(tx: Tx, userId: string, id: string) {
  if (!validId(id)) throw new ApiError("Invalid image.");
  const [a] = await tx
    .select({ id: s.assets.id })
    .from(s.assets)
    .where(and(eq(s.assets.id, id), eq(s.assets.userId, userId)));
  if (!a) throw new ApiError("Image not found in your library.", 404);
}
async function getPlanLimitsForUser(tx: Tx, userId: string) {
  const [profile] = await tx
    .select({ plan: s.profiles.plan, planStatus: s.profiles.planStatus })
    .from(s.profiles)
    .where(eq(s.profiles.id, userId))
    .limit(1);
  return effectiveLimits(profile?.plan, profile?.planStatus);
}
export async function mutate(userId: string, req: Record<string, unknown>) {
  const v =
    req.values && typeof req.values === "object" && !Array.isArray(req.values)
      ? (req.values as Record<string, unknown>)
      : {};
  return owned(userId, async (tx) => {
    if (req.action === "read") {
      await tx
        .update(s.settings)
        .set({ readAt: new Date().toISOString() })
        .where(eq(s.settings.userId, userId));
      return;
    }
    if (req.action === "settings") {
      const name = textValue(v.name, 80, true),
        bio = textValue(v.bio, 1000),
        workspaceName = textValue(v.workspaceName, 60, true);
      const theme = pick(v.theme, ["dark", "light"], "theme");
      const platforms = Array.isArray(v.platforms)
        ? [...new Set(v.platforms.map((p) => pick(p, PLATFORMS, "platform")))]
        : [];
      const avatar = textValue(v.avatar, 150);
      if (avatar && avatar !== "/images/creator-avatar.jpg") {
        if (!avatar.startsWith("/api/media/"))
          throw new ApiError("Choose an image from your library.");
        await checkAsset(tx, userId, avatar.slice(11));
      }
      await tx
        .update(s.profiles)
        .set({ name, bio, avatar })
        .where(eq(s.profiles.id, userId));
      await tx
        .update(s.settings)
        .set({ theme, platforms, workspaceName })
        .where(eq(s.settings.userId, userId));
      await logActivity(
        tx,
        userId,
        "settings",
        "Profile updated",
        "Your workspace preferences were saved.",
      );
      return;
    }
    const entity = req.entity as keyof typeof tables;
    if (!Object.prototype.hasOwnProperty.call(tables, entity))
      throw new ApiError("Unknown item type.");
    const table = tables[entity],
      id = req.id;
    if (id !== undefined && id !== null && !validId(id))
      throw new ApiError("Invalid item identifier.");
    if (typeof id === "string") {
      const [existing] = await tx
        .select({ id: table.id })
        .from(table)
        .where(and(eq(table.id, id), eq(table.userId, userId)));
      if (!existing)
        throw new ApiError(
          "This item no longer exists in your workspace.",
          404,
        );
    }
    if (req.action === "delete") {
      if (!validId(id)) throw new ApiError("Choose an item to delete.");
      const titleCol =
        entity === "asset"
          ? s.assets.name
          : entity === "content"
            ? s.ideas.title
            : entity === "script"
              ? s.scripts.title
              : entity === "collection"
                ? s.collections.title
                : s.analytics.title;
      const [row] = await tx
        .select({ title: titleCol })
        .from(table)
        .where(and(eq(table.id, id), eq(table.userId, userId)));
      if (!row)
        throw new ApiError(
          "This item no longer exists in your workspace.",
          404,
        );
      if (entity === "asset") {
        await tx
          .update(s.ideas)
          .set({ cover: "" })
          .where(
            and(eq(s.ideas.userId, userId), eq(s.ideas.cover, `asset:${id}`)),
          );
        await tx
          .update(s.profiles)
          .set({ avatar: "" })
          .where(
            and(
              eq(s.profiles.id, userId),
              eq(s.profiles.avatar, `/api/media/${id}`),
            ),
          );
      }
      await tx
        .delete(table)
        .where(and(eq(table.id, id), eq(table.userId, userId)));
      await logActivity(
        tx,
        userId,
        entity,
        `${labels[entity]} deleted`,
        row.title,
      );
      return;
    }
    if (req.action !== "save") throw new ApiError("Unknown action.");
    const now = new Date().toISOString();
    const title = textValue(entity === "asset" ? v.name : v.title, 180, true);
    let savedId: string = typeof id === "string" ? id : "";
    if (entity === "content") {
      const platform = pick(v.platform, PLATFORMS, "platform");
      const status = pick(v.status, STATUSES, "status");
      const publishDate = dateValue(
        v.publishDate,
        status === "Scheduled" || status === "Published",
      );
      const publishTime = textValue(v.publishTime || "10:00", 5);
      if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(publishTime))
        throw new ApiError("Please choose a valid time.");
      const cover = textValue(v.cover, 80);
      if (!["", "desk", "ai", "camera"].includes(cover)) {
        if (!cover.startsWith("asset:")) throw new ApiError("Invalid cover.");
        await checkAsset(tx, userId, cover.slice(6));
      }
      const fields = {
        title,
        description: textValue(v.description, 20000),
        platform,
        category: textValue(v.category, 80),
        tags: tags(v.tags),
        cover,
        updatedAt: now,
      };
      if (savedId) {
        await tx
          .update(s.ideas)
          .set(fields)
          .where(and(eq(s.ideas.id, savedId), eq(s.ideas.userId, userId)));
        await tx
          .update(s.posts)
          .set({ status, publishDate, publishTime })
          .where(
            and(eq(s.posts.contentId, savedId), eq(s.posts.userId, userId)),
          );
      } else {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtext(${userId}))`,
        );
        const limits = await getPlanLimitsForUser(tx, userId);
        if (
          typeof limits.maxProjects === "number" &&
          Number.isFinite(limits.maxProjects)
        ) {
          const [countRow] = await tx
            .select({ count: sql<number>`count(*)::int` })
            .from(s.ideas)
            .where(eq(s.ideas.userId, userId));
          if (countRow.count >= limits.maxProjects) {
            throw new ApiError(
              `Your ${limits.name || "current"} plan allows up to ${limits.maxProjects} content projects. Delete an existing item or upgrade your plan.`,
              403,
            );
          }
        }
        const [row] = await tx
          .insert(s.ideas)
          .values({ userId, ...fields })
          .returning({ id: s.ideas.id });
        savedId = row.id;
        await tx
          .insert(s.posts)
          .values({
            userId,
            contentId: savedId,
            status,
            publishDate,
            publishTime,
          });
      }
    } else if (entity === "script") {
      const fields = {
        title,
        folder: textValue(v.folder, 80) || "Unfiled",
        hook: textValue(v.hook, 12000),
        intro: textValue(v.intro, 15000),
        body: textValue(v.body, 50000),
        conclusion: textValue(v.conclusion, 15000),
        isTemplate: v.isTemplate === true,
        updatedAt: now,
      };
      if (fields.isTemplate) {
        let wasTemplate = false;
        if (savedId) {
          const [prev] = await tx
            .select({ isTemplate: s.scripts.isTemplate })
            .from(s.scripts)
            .where(and(eq(s.scripts.id, savedId), eq(s.scripts.userId, userId)))
            .limit(1);
          wasTemplate = Boolean(prev?.isTemplate);
        }
        if (!wasTemplate) {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtext(${userId}))`,
          );
          const limits = await getPlanLimitsForUser(tx, userId);
          if (
            typeof limits.maxTemplates === "number" &&
            Number.isFinite(limits.maxTemplates)
          ) {
            const [countRow] = await tx
              .select({ count: sql<number>`count(*)::int` })
              .from(s.scripts)
              .where(
                and(
                  eq(s.scripts.userId, userId),
                  eq(s.scripts.isTemplate, true),
                ),
              );
            if (countRow.count >= limits.maxTemplates) {
              throw new ApiError(
                `Your ${limits.name || "current"} plan allows up to ${limits.maxTemplates} script templates. Delete a template or upgrade your plan.`,
                403,
              );
            }
          }
        }
      }
      if (savedId)
        await tx
          .update(s.scripts)
          .set(fields)
          .where(and(eq(s.scripts.id, savedId), eq(s.scripts.userId, userId)));
      else {
        const [r] = await tx
          .insert(s.scripts)
          .values({ userId, ...fields })
          .returning({ id: s.scripts.id });
        savedId = r.id;
      }
    } else if (entity === "collection") {
      const list = tags(v.tags);
      if (!list.length) throw new ApiError("Add at least one hashtag.");
      const fields = {
        title,
        category: textValue(v.category, 80) || "General",
        tags: list,
        updatedAt: now,
      };
      if (savedId)
        await tx
          .update(s.collections)
          .set(fields)
          .where(
            and(
              eq(s.collections.id, savedId),
              eq(s.collections.userId, userId),
            ),
          );
      else {
        const [r] = await tx
          .insert(s.collections)
          .values({ userId, ...fields })
          .returning({ id: s.collections.id });
        savedId = r.id;
      }
    } else if (entity === "analytics") {
      const num = (k: string) => {
        const n = Number(v[k] || 0);
        if (!Number.isInteger(n) || n < 0 || n > 2147483647)
          throw new ApiError("Metrics must be non-negative whole numbers.");
        return n;
      };
      const contentId = v.contentId || null;
      if (contentId) {
        if (!validId(contentId)) throw new ApiError("Choose valid content.");
        const [c] = await tx
          .select({ id: s.ideas.id })
          .from(s.ideas)
          .where(and(eq(s.ideas.id, contentId), eq(s.ideas.userId, userId)));
        if (!c) throw new ApiError("Content not found.", 404);
      }
      const fields = {
        title,
        contentId: contentId as string | null,
        platform: pick(v.platform, PLATFORMS, "platform"),
        date: dateValue(v.date, true)!,
        views: num("views"),
        likes: num("likes"),
        comments: num("comments"),
        followers: num("followers"),
      };
      if (savedId)
        await tx
          .update(s.analytics)
          .set(fields)
          .where(
            and(eq(s.analytics.id, savedId), eq(s.analytics.userId, userId)),
          );
      else {
        const [r] = await tx
          .insert(s.analytics)
          .values({ userId, ...fields })
          .returning({ id: s.analytics.id });
        savedId = r.id;
      }
    } else {
      if (!savedId) throw new ApiError("Upload a file first.");
      await tx
        .update(s.assets)
        .set({ name: title, folder: textValue(v.folder, 80) || "Uploads" })
        .where(and(eq(s.assets.id, savedId), eq(s.assets.userId, userId)));
    }
    await logActivity(
      tx,
      userId,
      entity,
      `${labels[entity]} ${id ? "updated" : "created"}`,
      title,
      savedId,
    );
  });
}
