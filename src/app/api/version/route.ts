import { APP_VERSION } from "@/lib/releases";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    {
      name: "CreatorKit",
      version: APP_VERSION,
      minDesktopVersion: "1.0.0",
      downloadPage: "/download",
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
