import { desc, eq } from "drizzle-orm";
import * as s from "@/db/schema";
import { canUseExport, effectiveLimits } from "@/lib/plans";
import {
  ApiError,
  checkRequest,
  fail,
  owned,
  readJson,
  requireUser,
} from "@/lib/server";

export const dynamic = "force-dynamic";

type ExportFormat = "json" | "csv";

function csvCell(value: unknown): string {
  const raw =
    value === null || value === undefined
      ? ""
      : Array.isArray(value)
        ? value.join(", ")
        : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function toCsv(data: {
  content: Array<Record<string, unknown>>;
  scripts: Array<Record<string, unknown>>;
  hashtags: Array<Record<string, unknown>>;
  analytics: Array<Record<string, unknown>>;
}): string {
  const lines: string[] = [];

  lines.push("section,id,title,category_or_folder,platform,status,date,time,tags,views,likes,comments,followers,is_template,content");
  for (const row of data.content) {
    lines.push(
      [
        "content",
        row.id,
        row.title,
        row.category,
        row.platform,
        row.status,
        row.publishDate,
        row.publishTime,
        row.tags,
        "",
        "",
        "",
        "",
        "",
        row.description,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  for (const row of data.scripts) {
    const combined = [row.hook, row.intro, row.body, row.conclusion]
      .filter(Boolean)
      .join("\n\n");
    lines.push(
      [
        "script",
        row.id,
        row.title,
        row.folder,
        "",
        "",
        row.updatedAt,
        "",
        "",
        "",
        "",
        "",
        "",
        row.isTemplate,
        combined,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  for (const row of data.hashtags) {
    lines.push(
      [
        "hashtag_collection",
        row.id,
        row.title,
        row.category,
        "",
        "",
        row.updatedAt,
        "",
        row.tags,
        "",
        "",
        "",
        "",
        "",
        "",
      ]
        .map(csvCell)
        .join(","),
    );
  }
  for (const row of data.analytics) {
    lines.push(
      [
        "analytics",
        row.id,
        row.title,
        "",
        row.platform,
        "",
        row.date,
        "",
        "",
        row.views,
        row.likes,
        row.comments,
        row.followers,
        "",
        "",
      ]
        .map(csvCell)
        .join(","),
    );
  }

  return lines.join("\r\n");
}

function parseFormat(value: unknown): ExportFormat {
  if (value === undefined || value === null || value === "") return "json";
  if (value === "json" || value === "csv") return value;
  throw new ApiError("Export format must be json or csv.", 400);
}

async function runExport(userId: string, format: ExportFormat) {
  const payload = await owned(userId, async (tx) => {
    const [profile] = await tx
      .select({
        plan: s.profiles.plan,
        planStatus: s.profiles.planStatus,
      })
      .from(s.profiles)
      .where(eq(s.profiles.id, userId))
      .limit(1);

    if (!profile) {
      throw new ApiError("Workspace not found. Please sign in.", 401);
    }

    if (!canUseExport(profile.plan, profile.planStatus)) {
      throw new ApiError(
        "Workspace export is available on Starter and Pro plans. Upgrade your plan to export your data.",
        403,
      );
    }

    const content = await tx
      .select({
        id: s.ideas.id,
        title: s.ideas.title,
        description: s.ideas.description,
        platform: s.ideas.platform,
        category: s.ideas.category,
        tags: s.ideas.tags,
        status: s.posts.status,
        publishDate: s.posts.publishDate,
        publishTime: s.posts.publishTime,
        createdAt: s.ideas.createdAt,
        updatedAt: s.ideas.updatedAt,
      })
      .from(s.ideas)
      .innerJoin(s.posts, eq(s.posts.contentId, s.ideas.id))
      .where(eq(s.ideas.userId, userId))
      .orderBy(desc(s.ideas.updatedAt));

    const scripts = await tx
      .select({
        id: s.scripts.id,
        title: s.scripts.title,
        folder: s.scripts.folder,
        hook: s.scripts.hook,
        intro: s.scripts.intro,
        body: s.scripts.body,
        conclusion: s.scripts.conclusion,
        isTemplate: s.scripts.isTemplate,
        createdAt: s.scripts.createdAt,
        updatedAt: s.scripts.updatedAt,
      })
      .from(s.scripts)
      .where(eq(s.scripts.userId, userId))
      .orderBy(desc(s.scripts.updatedAt));

    const hashtags = await tx
      .select({
        id: s.collections.id,
        title: s.collections.title,
        category: s.collections.category,
        tags: s.collections.tags,
        createdAt: s.collections.createdAt,
        updatedAt: s.collections.updatedAt,
      })
      .from(s.collections)
      .where(eq(s.collections.userId, userId))
      .orderBy(desc(s.collections.updatedAt));

    const analytics = await tx
      .select({
        id: s.analytics.id,
        contentId: s.analytics.contentId,
        title: s.analytics.title,
        platform: s.analytics.platform,
        date: s.analytics.date,
        views: s.analytics.views,
        likes: s.analytics.likes,
        comments: s.analytics.comments,
        followers: s.analytics.followers,
        createdAt: s.analytics.createdAt,
      })
      .from(s.analytics)
      .where(eq(s.analytics.userId, userId))
      .orderBy(desc(s.analytics.date), desc(s.analytics.createdAt));

    return {
      exportedAt: new Date().toISOString(),
      plan: effectiveLimits(profile.plan, profile.planStatus).id,
      content,
      scripts,
      hashtags,
      analytics,
    };
  });

  const stamp = new Date().toISOString().slice(0, 10);
  if (format === "csv") {
    const csv = toCsv(payload);
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="creatorkit-export-${stamp}.csv"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="creatorkit-export-${stamp}.json"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(req: Request) {
  try {
    checkRequest(req);
    const userId = await requireUser();
    const url = new URL(req.url);
    const format = parseFormat(url.searchParams.get("format"));
    return await runExport(userId, format);
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const userId = await requireUser();
    const url = new URL(req.url);
    const format = parseFormat(body.format ?? url.searchParams.get("format"));
    return await runExport(userId, format);
  } catch (e) {
    return fail(e);
  }
}
