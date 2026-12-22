import { db } from "@/db";
import { supportRequests } from "@/db/schema";
import {
  ApiError,
  fail,
  getClientIp,
  identity,
  rateLimit,
  readJson,
  textValue,
} from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const ip = getClientIp(req);
    await rateLimit(`contact:${ip}`, 10, 60);

    const name = textValue(body.name, 100, true);
    const email = textValue(body.email, 254, true).toLowerCase();
    const subject = textValue(body.subject, 160, true);
    const message = textValue(body.message, 4000, true);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ApiError("Enter a valid email address.");
    }

    const userId = await identity();
    await db.insert(supportRequests).values({
      name,
      email,
      subject,
      message,
      userId,
      status: "open",
    });

    return Response.json({ ok: true }, { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
