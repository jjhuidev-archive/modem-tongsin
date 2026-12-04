import { randomUUID } from "crypto";
import {
  NOTICE_LIST_MAX_PAGE,
  NOTICE_LIST_PAGE_SIZE,
} from "./notice-list";
import type { Notice, NoticeListResponse } from "./types";

const globalForMock = globalThis as unknown as {
  __modemTongsinMockNotices?: Notice[];
};

function seedNotices(): Notice[] {
  const now = Date.now();
  return [
    {
      id: randomUUID(),
      title: "모뎀통신 베타 — 피드백은 채널 글로 남겨 주세요.",
      body: "포트폴리오 데모 버전입니다. 버그·제안은 광장(KR-ALL-PLAZA) 채널에 짧게 남겨 주시면 감사합니다. 개인정보·연락처는 올리지 마세요.",
      pinned: true,
      created_at: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: randomUUID(),
      title: "위치(GPS)는 브라우저에서만 처리됩니다.",
      body: "내 위치(F3)는 좌표를 서버에 저장하지 않고, 가까운 읍·면·동 채널 매칭·날씨 조회에만 일시 사용합니다.",
      pinned: false,
      created_at: new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: randomUUID(),
      title: "게시글은 설정된 시간 후 자동 삭제됩니다.",
      body: "휘발성 채널 특성상 글은 TTL이 지나면 Cron으로 정리됩니다. 중요 공지는 이 게시판을 이용하세요.",
      pinned: false,
      created_at: new Date(now - 9 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
}

function getNotices(): Notice[] {
  if (!globalForMock.__modemTongsinMockNotices) {
    globalForMock.__modemTongsinMockNotices = seedNotices();
  }
  return globalForMock.__modemTongsinMockNotices;
}

function sortedNotices(): Notice[] {
  return [...getNotices()].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export async function mockListNotices(page: number): Promise<NoticeListResponse> {
  const all = sortedNotices();
  const totalCount = all.length;
  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / NOTICE_LIST_PAGE_SIZE)
  );
  const safePage = Math.min(Math.max(1, page), NOTICE_LIST_MAX_PAGE, totalPages);
  const from = (safePage - 1) * NOTICE_LIST_PAGE_SIZE;
  const notices = all.slice(from, from + NOTICE_LIST_PAGE_SIZE);

  return {
    notices,
    page: safePage,
    pageSize: NOTICE_LIST_PAGE_SIZE,
    totalCount,
    totalPages,
  };
}