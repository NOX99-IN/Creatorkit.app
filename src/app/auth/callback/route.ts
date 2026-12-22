import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, settings } from "@/db/schema";
import { getAppOrigin, hostedAuth, revokeSession, supabase } from "@/lib/server";

// Supabase verifies the PKCE code against the initiating browser's verifier cookie.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = getAppOrigin(request);
  const failure = () =>
    NextResponse.redirect(new URL("/signin?verification=retry", origin));
  if (!hostedAuth || !url.searchParams.get("code")) return failure();
  try {
    const client = await supabase();
    const exchanged = await client.auth.exchangeCodeForSession(
      url.searchParams.get("code")!,
    );
    if (exchanged.error) return failure();
    const { data } = await client.auth.getUser();
    if (!data.user?.email) return failure();
    const user = data.user;
    const [existing] = await db
      .select({ status: profiles.status })
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);
    if (existing?.status === "suspended") {
      await client.auth.signOut({ scope: "local" });
      return failure();
    }
    await db.transaction(async (tx) => {
      await tx
        .insert(profiles)
        .values({
          id: user.id,
          email: user.email,
          name: String(
            user.user_metadata.name || user.email!.split("@")[0],
          ).slice(0, 80),
          provider: "supabase",
        })
        .onConflictDoNothing();
      await tx
        .insert(settings)
        .values({ userId: user.id })
        .onConflictDoNothing();
    });
    await revokeSession();
    (await cookies()).delete("ck_signed_out");
    return NextResponse.redirect(new URL("/app", origin));
  } catch {
    return failure();
  }
}
