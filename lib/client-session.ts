"use client";

import { isBjdongCode } from "./bjdong-code";
import { getChannelByCode } from "./regions-gps";
import { validateNickname } from "./validation";

const SESSION_KEY = "modem_tongsin_session";
const REPORTED_KEY = "modem_tongsin_reported";
const LAST_NICKNAME_KEY = "modem_tongsin_last_nickname";

const ADJECTIVES = [
  "졸린",
  "바쁜",
  "느긋한",
  "호기심많은",
  "조용한",
  "엉뚱한",
  "용감한",
  "수줍은",
];

const ANIMALS = [
  "고양이",
  "다람쥐",
  "너구리",
  "수달",
  "펭귄",
  "참새",
  "두더지",
  "여우",
];

export interface ClientSession {
  token: string;
  nickname: string;
}

function randomInt(max: number): number {
  return Math.floor(Math.random() * max);
}

export function generateNickname(
  regionCode: string,
  shortPrefix?: string
): string {
  const ch = getChannelByCode(regionCode);
  const prefix =
    shortPrefix ??
    ch?.shortName ??
    (isBjdongCode(regionCode) ? "동네" : "익명");
  const adj = ADJECTIVES[randomInt(ADJECTIVES.length)];
  const animal = ANIMALS[randomInt(ANIMALS.length)];
  const num = String(randomInt(100)).padStart(2, "0");
  return `${prefix}_${adj}${animal}${num}`;
}

function newToken(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${randomInt(1_000_000)}`;
}

function loadPersistedNickname(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LAST_NICKNAME_KEY);
    if (!raw) return null;
    const trimmed = raw.trim();
    if (validateNickname(trimmed).ok) return trimmed;
  } catch {
    /* private mode / quota */
  }
  return null;
}

function persistLastNickname(nickname: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LAST_NICKNAME_KEY, nickname.trim());
  } catch {
    /* private mode / quota */
  }
}

export function loadOrCreateSession(regionCode: string): ClientSession {
  if (typeof window === "undefined") {
    return { token: "ssr", nickname: "익명_방문자00" };
  }

  const raw = sessionStorage.getItem(SESSION_KEY);
  if (raw) {
    try {
      const session = JSON.parse(raw) as ClientSession;
      persistLastNickname(session.nickname);
      return session;
    } catch {
      /* fallthrough */
    }
  }

  const session: ClientSession = {
    token: newToken(),
    nickname: loadPersistedNickname() ?? generateNickname(regionCode),
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  persistLastNickname(session.nickname);
  return session;
}

export function saveSession(session: ClientSession): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  persistLastNickname(session.nickname);
}

export function updateNickname(
  session: ClientSession,
  nickname: string
): ClientSession {
  const next = { ...session, nickname: nickname.trim() };
  saveSession(next);
  return next;
}

export function rerollNickname(
  session: ClientSession,
  regionCode: string,
  shortPrefix?: string
): ClientSession {
  const next = {
    ...session,
    nickname: generateNickname(regionCode, shortPrefix),
  };
  saveSession(next);
  return next;
}

export function getReportedPostIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  const raw = sessionStorage.getItem(REPORTED_KEY);
  if (!raw) return new Set();
  try {
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

export function markPostReported(postId: string): void {
  const set = getReportedPostIds();
  set.add(postId);
  sessionStorage.setItem(REPORTED_KEY, JSON.stringify([...set]));
}