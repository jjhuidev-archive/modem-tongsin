import { mockListNotices } from "./mock-notices";
import {
  NOTICE_LIST_MAX_PAGE,
  NOTICE_LIST_PAGE_SIZE,
} from "./notice-list";
import { getSupabaseServer, isSupabaseConfigured } from "./supabase-server";
import type { Notice, NoticeListResponse } from "./types";

function clampPage(page: number): number {
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.min(Math.floor(page), NOTICE_LIST_MAX_PAGE);
}

export async function listNotices(rawPage?: number): Promise<NoticeListResponse> {
  const page = clampPage(rawPage ?? 1);

  if (!isSupabaseConfigured()) {
    return mockListNotices(page);
  }

  const supabase = getSupabaseServer();
  if (!supabase) return mockListNotices(page);

  const from = (page - 1) * NOTICE_LIST_PAGE_SIZE;
  const to = from + NOTICE_LIST_PAGE_SIZE - 1;

  const { data, count, error } = await supabase
    .from("notices")
    .select("id, title, body, pinned, created_at", { count: "exact" })
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) throw new Error(error.message);

  const notices = (data ?? []) as Notice[];
  const totalCount = count ?? notices.length;
  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / NOTICE_LIST_PAGE_SIZE)
  );

  return {
    notices,
    page: Math.min(page, totalPages),
    pageSize: NOTICE_LIST_PAGE_SIZE,
    totalCount,
    totalPages,
  };
}