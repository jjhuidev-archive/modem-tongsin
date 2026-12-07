import { hashSessionToken } from "./hash";
import {
  mockCleanupExpired,
  mockCreatePost,
  mockListPosts,
  mockReportPost,
} from "./mock-db";
import { getOperatorReply, OPERATOR_NICK } from "./operator-reply";
import { POST_LIST_PAGE_SIZE as PAGE_SIZE } from "./post-list";
import { getSupabaseServer, isSupabaseConfigured } from "./supabase-server";
import type { Post, PostListResponse } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";
const COOLDOWN_MS = 5_000;
const DUPLICATE_BODY_MS = 4_000;
const REPORT_HIDE_THRESHOLD = 5;
const OPERATOR_SESSION_HASH = hashSessionToken("modem-tongsin:operator-bot");

const postCreateChains = new Map<
  string,
  Promise<{ post?: Post; error?: string; status: number }>
>();

export function useMockDb(): boolean {
  return !isSupabaseConfigured();
}

async function maybeInsertOperatorReply(
  supabase: SupabaseClient,
  input: {
    region_code: string;
    userBody: string;
    author_nickname: string;
    ttlHours: number;
    afterIso: string;
  }
): Promise<void> {
  if (input.author_nickname === OPERATOR_NICK) return;
  const reply = getOperatorReply(input.userBody);
  if (!reply) return;

  const baseMs = new Date(input.afterIso).getTime();
  const expiresAt = new Date(
    baseMs + input.ttlHours * 60 * 60 * 1000
  ).toISOString();

  const { error } = await supabase.from("posts").insert({
    region_code: input.region_code,
    author_nickname: OPERATOR_NICK,
    session_hash: OPERATOR_SESSION_HASH,
    body: reply,
    expires_at: expiresAt,
    created_at: new Date(baseMs + 50).toISOString(),
  });

  if (error) {
    console.error("동네지기 reply insert failed:", error.message);
  }
}

export async function listPosts(
  regionCode: string,
  cursor?: string | null
): Promise<PostListResponse> {
  if (useMockDb()) {
    return mockListPosts(regionCode, cursor);
  }

  const supabase = getSupabaseServer();
  if (!supabase) return mockListPosts(regionCode, cursor);

  let query = supabase
    .from("posts")
    .select(
      "id, region_code, author_nickname, body, expires_at, report_count, is_hidden, created_at"
    )
    .eq("region_code", regionCode)
    .eq("is_hidden", false)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);

  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const posts = (data ?? []) as Post[];
  const nextCursor =
    posts.length === PAGE_SIZE
      ? posts[posts.length - 1]?.created_at ?? null
      : null;

  return { posts, nextCursor };
}

export async function createPost(input: {
  region_code: string;
  author_nickname: string;
  session_token: string;
  body: string;
  ttlHours: number;
}): Promise<{ post?: Post; error?: string; status: number }> {
  const key = hashSessionToken(input.session_token);
  const prev = postCreateChains.get(key) ?? Promise.resolve();
  const task = prev
    .catch(() => undefined)
    .then(() => createPostUnlocked(input));
  postCreateChains.set(key, task);
  try {
    return await task;
  } finally {
    if (postCreateChains.get(key) === task) {
      postCreateChains.delete(key);
    }
  }
}

async function createPostUnlocked(input: {
  region_code: string;
  author_nickname: string;
  session_token: string;
  body: string;
  ttlHours: number;
}): Promise<{ post?: Post; error?: string; status: number }> {
  if (useMockDb()) {
    return mockCreatePost(input);
  }

  const supabase = getSupabaseServer();
  if (!supabase) return mockCreatePost(input);

  const sessionHash = hashSessionToken(input.session_token);
  const now = Date.now();
  const trimmedBody = input.body.trim();

  const { data: recent } = await supabase
    .from("posts")
    .select(
      "id, region_code, author_nickname, body, expires_at, report_count, is_hidden, created_at"
    )
    .eq("session_hash", sessionHash)
    .order("created_at", { ascending: false })
    .limit(3);

  const recentPosts = (recent ?? []) as Post[];
  const latest = recentPosts[0];
  if (
    latest?.created_at &&
    now - new Date(latest.created_at).getTime() < COOLDOWN_MS
  ) {
    return {
      status: 429,
      error: "도배 방지: 5초 후에 다시 전송해 주세요.",
    };
  }

  const duplicate = recentPosts.find(
    (p) =>
      p.body === trimmedBody &&
      p.region_code === input.region_code &&
      now - new Date(p.created_at).getTime() < DUPLICATE_BODY_MS
  );
  if (duplicate) {
    return { status: 201, post: duplicate };
  }

  const expiresAt = new Date(
    now + input.ttlHours * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from("posts")
    .insert({
      region_code: input.region_code,
      author_nickname: input.author_nickname,
      session_hash: sessionHash,
      body: trimmedBody,
      expires_at: expiresAt,
    })
    .select(
      "id, region_code, author_nickname, body, expires_at, report_count, is_hidden, created_at"
    )
    .single();

  if (error) {
    return { status: 500, error: error.message };
  }

  const post = data as Post;
  await maybeInsertOperatorReply(supabase, {
    region_code: input.region_code,
    userBody: trimmedBody,
    author_nickname: input.author_nickname,
    ttlHours: input.ttlHours,
    afterIso: post.created_at,
  });

  return { status: 201, post };
}

export async function reportPost(
  postId: string,
  sessionToken: string
): Promise<{ ok: boolean; error?: string; status: number }> {
  if (useMockDb()) {
    return mockReportPost(postId, sessionToken);
  }

  const supabase = getSupabaseServer();
  if (!supabase) return mockReportPost(postId, sessionToken);

  const reporterHash = hashSessionToken(sessionToken);

  const { error: insertError } = await supabase.from("post_reports").insert({
    post_id: postId,
    reporter_session_hash: reporterHash,
  });

  if (insertError) {
    if (insertError.code === "23505") {
      return { status: 409, ok: false, error: "이미 신고한 글입니다." };
    }
    return { status: 500, ok: false, error: insertError.message };
  }

  const { data: post, error: fetchError } = await supabase
    .from("posts")
    .select("report_count")
    .eq("id", postId)
    .single();

  if (fetchError || !post) {
    return { status: 404, ok: false, error: "게시글을 찾을 수 없습니다." };
  }

  const nextCount = (post.report_count as number) + 1;
  const { error: updateError } = await supabase
    .from("posts")
    .update({
      report_count: nextCount,
      is_hidden: nextCount >= REPORT_HIDE_THRESHOLD,
    })
    .eq("id", postId);

  if (updateError) {
    return { status: 500, ok: false, error: updateError.message };
  }

  return { status: 200, ok: true };
}

/** 만료 글 DB 삭제 — 크론용 (배치 반복, 실행당 상한) */
const CLEANUP_BATCH_SIZE = 500;
const CLEANUP_MAX_BATCHES = 40;

export async function cleanupExpiredPosts(): Promise<{ deleted: number }> {
  if (useMockDb()) {
    return mockCleanupExpired(CLEANUP_BATCH_SIZE);
  }

  const supabase = getSupabaseServer();
  if (!supabase) return mockCleanupExpired(CLEANUP_BATCH_SIZE);

  const nowIso = new Date().toISOString();
  let deleted = 0;

  for (let batch = 0; batch < CLEANUP_MAX_BATCHES; batch++) {
    const { data: rows, error: selectError } = await supabase
      .from("posts")
      .select("id")
      .lte("expires_at", nowIso)
      .order("expires_at", { ascending: true })
      .limit(CLEANUP_BATCH_SIZE);

    if (selectError) throw new Error(selectError.message);
    if (!rows?.length) break;

    const ids = rows.map((r) => r.id as string);
    const { error: deleteError } = await supabase
      .from("posts")
      .delete()
      .in("id", ids);

    if (deleteError) throw new Error(deleteError.message);
    deleted += ids.length;
    if (ids.length < CLEANUP_BATCH_SIZE) break;
  }

  return { deleted };
}