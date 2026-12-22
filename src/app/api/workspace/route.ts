import { fail, rateLimit, readJson, requireUser } from "@/lib/server";
import { loadWorkspace, mutate } from "@/lib/workspace";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return Response.json(
      { workspace: await loadWorkspace(await requireUser()) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return fail(e);
  }
}
export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const id = await requireUser();
    await rateLimit(`workspace:${id}`, 120, 5);
    await mutate(id, body);
    return Response.json(
      { workspace: await loadWorkspace(id) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return fail(e);
  }
}
