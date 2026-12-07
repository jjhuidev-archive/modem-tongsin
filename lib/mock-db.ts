import { randomUUID } from "crypto";
import { hashSessionToken } from "./hash";
import { getOperatorReply, OPERATOR_NICK } from "./operator-reply";
import { POST_LIST_PAGE_SIZE as PAGE_SIZE } from "./post-list";
import { POST_TTL_HOURS } from "./post-ttl";
import { SYSTEM_NICK } from "./system-constants";
import type { Post, PostListResponse } from "./types";

const COOLDOWN_MS = 5_000;
const REPORT_HIDE_THRESHOLD = 5;
const OPERATOR_SESSION_HASH = hashSessionToken("modem-tongsin:operator-bot");
const SYSTEM_SESSION_HASH = hashSessionToken("modem-tongsin:system-broadcast");

type MockReportKey = string;

type StoredPost = Post & { session_hash: string };

interface MockState {
  posts: StoredPost[];
  reports: Set<MockReportKey>;
}

const globalForMock = globalThis as unknown as {
  __modemTongsinMock?: MockState;
};

function getState(): MockState {
  if (!globalForMock.__modemTongsinMock) {
    globalForMock.__modemTongsinMock = {
      posts: seedMockPosts(),
      reports: new Set(),
    };
  }
  return globalForMock.__modemTongsinMock;
}

function seedMockPosts(): StoredPost[] {
  const now = Date.now();
  return [
    {
      id: randomUUID(),
      region_code: "KR-ALL-PLAZA",
      author_nickname: "광장_느긋한너구리17",
      body: "○ 감성 복구 완료. GPS는 로컬에서만 처리됩니다.",
      expires_at: new Date(now + 6 * 60 * 60 * 1000).toISOString(),
      report_count: 0,
      is_hidden: false,
      created_at: new Date(now - 12 * 60 * 1000).toISOString(),
      session_hash: "seed",
    },
    {
      id: randomUUID(),
      region_code: "KR-11-590-SADANG",
      author_nickname: "사당_졸린고양이42",
      body: "사당 채널 테스트 중… 새로고침(F5)으로 목록을 갱신하세요.",
      expires_at: new Date(now + 5 * 60 * 60 * 1000).toISOString(),
      report_count: 0,
      is_hidden: false,
      created_at: new Date(now - 45 * 60 * 1000).toISOString(),
      session_hash: "seed",
    },
  ];
}

function notExpired(post: Post): boolean {
  return new Date(post.expires_at).getTime() > Date.now() && !post.is_hidden;
}

export async function mockListPosts(
  regionCode: string,
  cursor?: string | null
): Promise<PostListResponse> {
  const state = getState();
  const sorted = state.posts
    .filter((p) => p.region_code === regionCode && notExpired(p))
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

  let start = 0;
  if (cursor) {
    const idx = sorted.findIndex((p) => p.created_at === cursor);
    start = idx >= 0 ? idx + 1 : 0;
  }

  const slice = sorted.slice(start, start + PAGE_SIZE);
  const nextCursor =
    start + PAGE_SIZE < sorted.length
      ? slice[slice.length - 1]?.created_at ?? null
      : null;

  return { posts: slice, nextCursor };
}

const DUPLICATE_BODY_MS = 4_000;

export async function mockCreatePost(input: {
  region_code: string;
  author_nickname: string;
  session_token: string;
  body: string;
  ttlHours: number;
}): Promise<{ post?: Post; error?: string; status: number }> {
  const state = getState();
  const sessionHash = hashSessionToken(input.session_token);
  const now = Date.now();
  const trimmedBody = input.body.trim();

  const mine = state.posts
    .filter((p) => p.session_hash === sessionHash)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

  const last = mine[0];

  if (last && now - new Date(last.created_at).getTime() < COOLDOWN_MS) {
    return {
      status: 429,
      error: "도배 방지: 5초 후에 다시 전송해 주세요.",
    };
  }

  const duplicate = mine.find(
    (p) =>
      p.body === trimmedBody &&
      p.region_code === input.region_code &&
      now - new Date(p.created_at).getTime() < DUPLICATE_BODY_MS
  );
  if (duplicate) {
    const publicPost: Post = {
      id: duplicate.id,
      region_code: duplicate.region_code,
      author_nickname: duplicate.author_nickname,
      body: duplicate.body,
      expires_at: duplicate.expires_at,
      report_count: duplicate.report_count,
      is_hidden: duplicate.is_hidden,
      created_at: duplicate.created_at,
    };
    return { status: 201, post: publicPost };
  }

  const post: StoredPost = {
    id: randomUUID(),
    region_code: input.region_code,
    author_nickname: input.author_nickname,
    body: trimmedBody,
    expires_at: new Date(
      now + input.ttlHours * 60 * 60 * 1000
    ).toISOString(),
    report_count: 0,
    is_hidden: false,
    created_at: new Date(now).toISOString(),
    session_hash: sessionHash,
  };

  state.posts.unshift(post);

  if (input.author_nickname !== OPERATOR_NICK) {
    const reply = getOperatorReply(post.body);
    if (reply) {
      const replyAt = now + 50;
      state.posts.unshift({
        id: randomUUID(),
        region_code: input.region_code,
        author_nickname: OPERATOR_NICK,
        body: reply,
        expires_at: new Date(
          replyAt + input.ttlHours * 60 * 60 * 1000
        ).toISOString(),
        report_count: 0,
        is_hidden: false,
        created_at: new Date(replyAt).toISOString(),
        session_hash: OPERATOR_SESSION_HASH,
      });
    }
  }

  const publicPost: Post = {
    id: post.id,
    region_code: post.region_code,
    author_nickname: post.author_nickname,
    body: post.body,
    expires_at: post.expires_at,
    report_count: post.report_count,
    is_hidden: post.is_hidden,
    created_at: post.created_at,
  };
  return { status: 201, post: publicPost };
}

export async function mockReportPost(
  postId: string,
  sessionToken: string
): Promise<{ ok: boolean; error?: string; status: number }> {
  const state = getState();
  const post = state.posts.find((p) => p.id === postId);
  if (!post) {
    return { status: 404, ok: false, error: "게시글을 찾을 수 없습니다." };
  }

  const reporterHash = hashSessionToken(sessionToken);
  const key: MockReportKey = `${postId}:${reporterHash}`;
  if (state.reports.has(key)) {
    return { status: 409, ok: false, error: "이미 신고한 글입니다." };
  }

  state.reports.add(key);
  post.report_count += 1;
  if (post.report_count >= REPORT_HIDE_THRESHOLD) {
    post.is_hidden = true;
  }

  return { status: 200, ok: true };
}

export function mockBroadcastSystemPosts(
  regionCodes: string[],
  body: string
): number {
  const state = getState();
  const now = Date.now();
  const expiresAt = new Date(
    now + POST_TTL_HOURS * 60 * 60 * 1000
  ).toISOString();
  const createdAt = new Date(now).toISOString();

  for (const region_code of regionCodes) {
    state.posts.unshift({
      id: randomUUID(),
      region_code,
      author_nickname: SYSTEM_NICK,
      body,
      expires_at: expiresAt,
      report_count: 0,
      is_hidden: false,
      created_at: createdAt,
      session_hash: SYSTEM_SESSION_HASH,
    });
  }
  return regionCodes.length;
}

export async function mockCleanupExpired(
  limit = 500
): Promise<{ deleted: number }> {
  const state = getState();
  const now = Date.now();
  const before = state.posts.length;
  state.posts = state.posts.filter(
    (p) => new Date(p.expires_at).getTime() > now
  );
  return { deleted: before - state.posts.length };
}