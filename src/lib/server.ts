import "server-only";
import { db } from "@/db";
import * as s from "@/db/schema";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { createServerClient } from "@supabase/ssr";

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export async function owned<T>(id: string, work: (tx: Tx) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local role creatorkit_member`);
    await tx.execute(sql`select set_config('app.creator_id', ${id}, true)`);
    return work(tx);
  });
}
export const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const derive = promisify(scrypt);
export async function passwordHash(password: string) {
  const salt = randomBytes(24).toString("hex");
  return `${salt}:${((await derive(password, salt, 64)) as Buffer).toString("hex")}`;
}
export async function passwordMatches(password: string, stored: string) {
  const [salt, value] = stored.split(":");
  if (!salt || !value) return false;
  const test = (await derive(password, salt, 64)) as Buffer;
  const original = Buffer.from(value, "hex");
  return original.length === test.length && timingSafeEqual(original, test);
}
export const hostedAuth = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
);
export async function supabase() {
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (entries) =>
          entries.forEach(({ name, value, options }) =>
            jar.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
            }),
          ),
      },
    },
  );
}
export async function identity(): Promise<string | null> {
  const jar = await cookies();
  const raw = jar.get("ck_session")?.value;
  if (raw && /^[a-f0-9]{64}$/.test(raw)) {
    const [record] = await db
      .select({ id: s.sessions.userId })
      .from(s.sessions)
      .where(
        and(
          eq(s.sessions.token, hash(raw)),
          gt(s.sessions.expiresAt, new Date()),
        ),
      )
      .limit(1);
    if (record) return record.id;
  }
  if (hostedAuth && jar.getAll().some((c) => c.name.startsWith("sb-"))) {
    const client = await supabase();
    const { data } = await client.auth.getUser();
    if (data.user) return data.user.id;
  }
  return null;
}
export async function requireUser() {
  const id = await identity();
  if (!id)
    throw new ApiError("Your session has ended. Please sign in again.", 401);
  const [p] = await db
    .select({ status: s.profiles.status })
    .from(s.profiles)
    .where(eq(s.profiles.id, id))
    .limit(1);
  if (!p)
    throw new ApiError("Your session has ended. Please sign in again.", 401);
  if (p.status === "suspended")
    throw new ApiError(
      "Your account has been suspended. Please contact support.",
      403,
    );
  return id;
}
export function getClientIp(request: Request): string {
  // Prefer platform-set single-IP headers before falling back to X-Forwarded-For's rightmost proxy hop.
  const platformIp =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip");
  if (platformIp) return platformIp.split(",")[0].trim() || "local";
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((v) => v.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return "local";
}
export function getAppOrigin(request: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    let parsed: URL;
    try {
      parsed = new URL(configured);
    } catch {
      throw new ApiError("Server APP_URL is misconfigured.", 500);
    }
    if (
      process.env.NODE_ENV === "production" &&
      parsed.protocol !== "https:" &&
      parsed.hostname !== "localhost" &&
      parsed.hostname !== "127.0.0.1"
    ) {
      throw new ApiError("APP_URL must use HTTPS in production.", 500);
    }
    return parsed.origin;
  }
  if (process.env.NODE_ENV === "production") {
    throw new ApiError("APP_URL must be configured in production.", 500);
  }
  return new URL(request.url).origin;
}
export async function revokeSession() {
  const jar = await cookies();
  const raw = jar.get("ck_session")?.value;
  if (raw) await db.delete(s.sessions).where(eq(s.sessions.token, hash(raw)));
  jar.delete("ck_session");
}
export function isSecureRequest(request: Request) {
  if (process.env.NODE_ENV === "production") {
    const host = (request.headers.get("host") || "").toLowerCase();
    const isLocal =
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      host.startsWith("[::1]");
    if (!isLocal) return true;
  }
  return (
    new URL(request.url).protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https"
  );
}
export async function openSession(id: string, request: Request) {
  await revokeSession();
  const raw = randomBytes(32).toString("hex");
  const age = 60 * 60 * 24 * 30;
  await db
    .insert(s.sessions)
    .values({
      token: hash(raw),
      userId: id,
      expiresAt: new Date(Date.now() + age * 1000),
    });
  const jar = await cookies();
  jar.delete("ck_signed_out");
  jar.set("ck_session", raw, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(request),
    maxAge: age,
    path: "/",
  });
}
export async function rateLimit(key: string, max: number, minutes = 15) {
  const since = new Date(Date.now() - minutes * 60000);
  const [row] = await db
    .insert(s.authLimits)
    .values({ key: hash(key), count: 1 })
    .onConflictDoUpdate({
      target: s.authLimits.key,
      set: {
        count: sql`case when ${s.authLimits.since} < ${since.toISOString()}::timestamptz then 1 else ${s.authLimits.count} + 1 end`,
        since: sql`case when ${s.authLimits.since} < ${since.toISOString()}::timestamptz then now() else ${s.authLimits.since} end`,
      },
    })
    .returning();
  if (row.count > max)
    throw new ApiError(
      "Too many requests. Please try again in a few minutes.",
      429,
    );
}
export function checkRequest(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site")
    throw new ApiError("Cross-site requests are not allowed.", 403);
  const origin = req.headers.get("origin");
  if (origin) {
    let host: string;
    try {
      host = new URL(origin).host;
    } catch {
      throw new ApiError("Invalid request origin.", 403);
    }
    if (
      host !== req.headers.get("host") &&
      host !== req.headers.get("x-forwarded-host") &&
      host !== new URL(req.url).host
    )
      throw new ApiError("Invalid request origin.", 403);
  }
}
export async function readJson(req: Request) {
  checkRequest(req);
  if (!req.headers.get("content-type")?.includes("application/json"))
    throw new ApiError("A JSON request is required.", 415);
  const raw = await req.text();
  if (raw.length > 150000) throw new ApiError("This entry is too large.", 413);
  try {
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body))
      throw new Error();
    return body as Record<string, unknown>;
  } catch {
    throw new ApiError("Invalid request.");
  }
}
export function fail(error: unknown) {
  if (error instanceof ApiError)
    return Response.json({ error: error.message }, { status: error.status });
  console.error(
    "[CreatorKit]",
    error instanceof Error ? error.message : "Request failed",
  );
  return Response.json(
    { error: "We couldn’t complete that request. Please try again." },
    { status: 500 },
  );
}
export const validId = (id: unknown): id is string =>
  typeof id === "string" &&
  /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id);
export const textValue = (v: unknown, max = 500, required = false) => {
  const value = typeof v === "string" ? v.trim() : "";
  if ((required && !value) || value.length > max)
    throw new ApiError(
      required && !value
        ? "Please complete all required fields."
        : `Text must be ${max} characters or fewer.`,
    );
  return value;
};
