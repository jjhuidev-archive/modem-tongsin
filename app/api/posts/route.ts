import { NextRequest, NextResponse } from "next/server";
import { createPost, listPosts } from "@/lib/posts-service";
import { POST_TTL_HOURS } from "@/lib/post-ttl";
import { formatSupabaseClientError } from "@/lib/supabase-error";
import { validateNickname, validatePostBody } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const regionCode = request.nextUrl.searchParams.get("region_code");
  const cursor = request.nextUrl.searchParams.get("cursor");

  if (!regionCode) {
    return NextResponse.json(
      { error: "region_code가 필요합니다." },
      { status: 400 }
    );
  }

  try {
    const result = await listPosts(regionCode, cursor);
    return NextResponse.json(result);
  } catch (e) {
    const raw = e instanceof Error ? e.message : "조회 실패";
    return NextResponse.json(
      { error: formatSupabaseClientError(raw) },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON 본문이 필요합니다." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const region_code = String(data.region_code ?? "");
  const author_nickname = String(data.author_nickname ?? "");
  const session_token = String(data.session_token ?? "");
  const text = String(data.body ?? "");
  if (!region_code || !author_nickname || !session_token) {
    return NextResponse.json(
      { error: "필수 필드가 누락되었습니다." },
      { status: 400 }
    );
  }

  const nickValidation = validateNickname(author_nickname);
  if (!nickValidation.ok) {
    return NextResponse.json({ error: nickValidation.message }, { status: 400 });
  }

  const validation = validatePostBody(text);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.message }, { status: 400 });
  }

  const result = await createPost({
    region_code,
    author_nickname: author_nickname.trim(),
    session_token,
    body: text,
    ttlHours: POST_TTL_HOURS,
  });

  if (result.error) {
    return NextResponse.json(
      { error: formatSupabaseClientError(result.error) },
      { status: result.status }
    );
  }

  return NextResponse.json({ post: result.post }, { status: result.status });
}