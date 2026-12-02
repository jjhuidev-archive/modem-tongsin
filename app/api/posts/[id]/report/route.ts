import { NextRequest, NextResponse } from "next/server";
import { reportPost } from "@/lib/posts-service";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON 본문이 필요합니다." }, { status: 400 });
  }

  const session_token = String((body as { session_token?: string }).session_token ?? "");
  if (!session_token) {
    return NextResponse.json(
      { error: "session_token이 필요합니다." },
      { status: 400 }
    );
  }

  const result = await reportPost(id, session_token);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error ?? "신고 실패" },
      { status: result.status }
    );
  }

  return NextResponse.json({ ok: true });
}