"use client";

import { getBjdongLevel, isBjdongCode, PLAZA_REGION_CODE } from "./bjdong-code";
import { mapLegacyGpsToBjdong } from "./bjdong-client";
import { resolveRegionFromCoords } from "./regions-gps";

type DongPoint = { code: string; lat: number; lng: number };

const gpsCache = new Map<string, Record<string, [number, number]>>();
let indexPromise: Promise<{ sidos: { code: string }[] }> | null = null;

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function loadSidoGps(sido: string): Promise<Record<string, [number, number]>> {
  const cached = gpsCache.get(sido);
  if (cached) return cached;

  const res = await fetch(`/data/bjdong/dong-gps/${sido}.json`);
  if (!res.ok) throw new Error(`동 GPS 데이터 로드 실패: ${sido}`);
  const data = (await res.json()) as Record<string, [number, number]>;
  gpsCache.set(sido, data);
  return data;
}

async function loadBjdongIndex(): Promise<{ sidos: { code: string }[] }> {
  if (!indexPromise) {
    indexPromise = fetch("/data/bjdong/index.json").then((r) => {
      if (!r.ok) throw new Error("법정동 인덱스 로드 실패");
      return r.json() as Promise<{ sidos: { code: string }[] }>;
    });
  }
  return indexPromise;
}

function toPoints(map: Record<string, [number, number]>): DongPoint[] {
  return Object.entries(map).map(([code, [lat, lng]]) => ({
    code,
    lat,
    lng,
  }));
}

function nearestDong(
  lat: number,
  lng: number,
  points: DongPoint[]
): DongPoint | null {
  let best: DongPoint | null = null;
  let bestDist = Infinity;
  for (const p of points) {
    const d = haversineKm(lat, lng, p.lat, p.lng);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function toSigunguCode(code: string): string {
  return `${code.slice(0, 5)}00000`;
}

async function nearestAmongSidos(
  lat: number,
  lng: number
): Promise<DongPoint | null> {
  const index = await loadBjdongIndex();
  let best: DongPoint | null = null;
  for (const meta of index.sidos) {
    const map = await loadSidoGps(meta.code);
    const hit = nearestDong(lat, lng, toPoints(map));
    if (!hit) continue;
    if (
      !best ||
      haversineKm(lat, lng, hit.lat, hit.lng) <
        haversineKm(lat, lng, best.lat, best.lng)
    ) {
      best = hit;
    }
  }
  return best;
}

/**
 * GPS 좌표 → 가장 가까운 읍·면·동 법정동코드.
 * 거점 채널로 시·군·구 힌트를 잡은 뒤, 해당 구 안 동 중심점과 비교합니다.
 */
export async function resolveBjdongFromCoords(
  lat: number,
  lng: number
): Promise<string> {
  const legacy = resolveRegionFromCoords(lat, lng);
  const hint = await mapLegacyGpsToBjdong(legacy);

  if (hint === PLAZA_REGION_CODE || !isBjdongCode(hint)) {
    const wide = await nearestAmongSidos(lat, lng);
    return wide?.code ?? hint;
  }

  const sido = hint.slice(0, 2);
  const sigunguPrefix = hint.slice(0, 5);
  const gpsMap = await loadSidoGps(sido);
  let points = toPoints(gpsMap).filter((p) => p.code.slice(0, 5) === sigunguPrefix);

  if (points.length === 0) {
    points = toPoints(gpsMap);
  }

  const nearest = nearestDong(lat, lng, points);
  if (nearest) return nearest.code;

  if (getBjdongLevel(hint) === "sigungu") return hint;
  return toSigunguCode(hint);
}