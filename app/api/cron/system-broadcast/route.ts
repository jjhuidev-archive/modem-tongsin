import { NextRequest, NextResponse } from "next/server";
import { broadcastSystemWeatherToAllChannels } from "@/lib/system-broadcast.server";

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const header =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    request.headers.get("x-cron-secret");

  if (secret && header !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { body, regions } = await broadcastSystemWeatherToAllChannels();
    return NextResponse.json({ ok: true, regions, body });
  } catch (e) {
    const message = e instanceof Error ? e.message : "system-broadcast failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}