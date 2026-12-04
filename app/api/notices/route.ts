import { NextRequest, NextResponse } from "next/server";
import { listNotices } from "@/lib/notices-service";
import { formatSupabaseClientError } from "@/lib/supabase-error";

export async function GET(request: NextRequest) {
  const pageParam = request.nextUrl.searchParams.get("page");
  const page = pageParam ? Number.parseInt(pageParam, 10) : 1;

  try {
    const result = await listNotices(page);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (e) {
    const raw = e instanceof Error ? e.message : "조회 실패";
    return NextResponse.json(
      { error: formatSupabaseClientError(raw) },
      { status: 500 }
    );
  }
}