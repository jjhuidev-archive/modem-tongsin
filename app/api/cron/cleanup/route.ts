import { NextRequest, NextResponse } from "next/server";
import { cleanupExpiredPosts } from "@/lib/posts-service";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const header =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    request.headers.get("x-cron-secret");

  if (secret && header !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { deleted } = await cleanupExpiredPosts(500);
    return NextResponse.json({ ok: true, deleted });
  } catch (e) {
    const message = e instanceof Error ? e.message : "cleanup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}