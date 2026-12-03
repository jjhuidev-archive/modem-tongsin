import fs from "node:fs/promises";
import path from "node:path";
import { PLAZA_REGION_CODE } from "./bjdong-code";
import { hashSessionToken } from "./hash";
import { mockBroadcastSystemPosts } from "./mock-db";
import { POST_TTL_HOURS } from "./post-ttl";
import { SYSTEM_NICK } from "./system-constants";
import { getSupabaseServer, isSupabaseConfigured } from "./supabase-server";
import { formatWeatherLine } from "./weather-codes";
import { fetchCurrentWeather } from "./weather-fetch.server";

/** 전국 요약 좌표 (광장과 동일 — 채널마다 본문은 같음) */
const NATIONWIDE_LAT = 36.5;
const NATIONWIDE_LNG = 127.8;

const SYSTEM_SESSION_HASH = hashSessionToken("modem-tongsin:system-broadcast");

const INSERT_CHUNK = 200;

type SearchRow = [code: string, ...unknown[]];

let regionCodesCache: string[] | null = null;

export async function loadAllRegionCodes(): Promise<string[]> {
  if (regionCodesCache) return regionCodesCache;
  const file = path.join(process.cwd(), "public/data/bjdong/search-index.json");
  const raw = await fs.readFile(file, "utf8");
  const rows = JSON.parse(raw) as SearchRow[];
  const codes = rows.map((row) => row[0]).filter(Boolean);
  const set = new Set(codes);
  set.add(PLAZA_REGION_CODE);
  regionCodesCache = [...set];
  return regionCodesCache;
}

function kstParts(date = new Date()): { hour: number; clock: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return { hour, clock: `${String(hour).padStart(2, "0")}:${minute}` };
}

export function systemBroadcastSlotLabel(now = new Date()): string {
  const { hour } = kstParts(now);
  if (hour >= 5 && hour < 11) return "아침";
  if (hour >= 11 && hour < 15) return "점심";
  if (hour >= 15 && hour < 19) return "오후";
  return "저녁";
}

export async function buildNationwideSystemBody(now = new Date()): Promise<string> {
  const current = await fetchCurrentWeather(NATIONWIDE_LAT, NATIONWIDE_LNG);
  const line = formatWeatherLine(current);
  const slot = systemBroadcastSlotLabel(now);
  const { clock } = kstParts(now);
  const body = `○ [${slot} WX·전국] ${line} — ${clock} KST`;
  if (body.length > 250) {
    return `○ [${slot} WX·전국] ${line}`.slice(0, 250);
  }
  return body;
}

async function insertSupabaseChunks(
  regionCodes: string[],
  body: string
): Promise<number> {
  const supabase = getSupabaseServer();
  if (!supabase) return 0;

  const now = Date.now();
  const expiresAt = new Date(
    now + POST_TTL_HOURS * 60 * 60 * 1000
  ).toISOString();
  const createdAt = new Date(now).toISOString();

  let inserted = 0;
  for (let i = 0; i < regionCodes.length; i += INSERT_CHUNK) {
    const slice = regionCodes.slice(i, i + INSERT_CHUNK);
    const rows = slice.map((region_code) => ({
      region_code,
      author_nickname: SYSTEM_NICK,
      session_hash: SYSTEM_SESSION_HASH,
      body,
      expires_at: expiresAt,
      created_at: createdAt,
    }));

    const { error } = await supabase.from("posts").insert(rows);
    if (error) throw new Error(error.message);
    inserted += rows.length;
  }
  return inserted;
}

export async function broadcastSystemWeatherToAllChannels(): Promise<{
  body: string;
  regions: number;
}> {
  const body = await buildNationwideSystemBody();
  const regionCodes = await loadAllRegionCodes();

  let regions: number;
  if (!isSupabaseConfigured()) {
    regions = mockBroadcastSystemPosts(regionCodes, body);
  } else {
    regions = await insertSupabaseChunks(regionCodes, body);
  }

  return { body, regions };
}