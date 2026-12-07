import fs from "node:fs/promises";
import path from "node:path";
import { getBjdongLevel, isBjdongCode, isPlazaCode } from "./bjdong-code";
import {
  CHANNELS,
  DEFAULT_REGION_CODE,
  getChannelByCode,
} from "./regions-gps";

type Coords = { lat: number; lng: number };

let searchLabelMap: Map<string, string> | null = null;
let sigunguLabelMap: Map<string, string> | null = null;
const dongGpsCache = new Map<string, Record<string, [number, number]>>();

const dataRoot = path.join(process.cwd(), "public/data/bjdong");

function toSigunguCode(code: string): string {
  return `${code.slice(0, 5)}00000`;
}

function plazaCoords(): Coords {
  const plaza = getChannelByCode(DEFAULT_REGION_CODE) ?? CHANNELS[0];
  return { lat: plaza.lat, lng: plaza.lng };
}

async function loadSidoDongGps(
  sido: string
): Promise<Record<string, [number, number]>> {
  const cached = dongGpsCache.get(sido);
  if (cached) return cached;
  const filePath = path.join(dataRoot, "dong-gps", `${sido}.json`);
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const data = JSON.parse(raw) as Record<string, [number, number]>;
    dongGpsCache.set(sido, data);
    return data;
  } catch {
    const empty: Record<string, [number, number]> = {};
    dongGpsCache.set(sido, empty);
    return empty;
  }
}

/** 법정동 코드에 맞는 동·구 중심 좌표 (날씨 조회용) */
async function coordsForBjdong(code: string): Promise<Coords> {
  if (!isBjdongCode(code)) return plazaCoords();

  const sido = code.slice(0, 2);
  const map = await loadSidoDongGps(sido);
  const direct = map[code];
  if (direct) return { lat: direct[0], lng: direct[1] };

  const sigungu = toSigunguCode(code);
  const prefix = code.slice(0, 5);
  const inSigungu = Object.entries(map).filter(([c]) => c.slice(0, 5) === prefix);
  if (inSigungu.length > 0) {
    let latSum = 0;
    let lngSum = 0;
    for (const [, [la, ln]] of inSigungu) {
      latSum += la;
      lngSum += ln;
    }
    return {
      lat: latSum / inSigungu.length,
      lng: lngSum / inSigungu.length,
    };
  }

  const legacy = getChannelByCode(code);
  if (legacy) return { lat: legacy.lat, lng: legacy.lng };

  return plazaCoords();
}

export async function resolveCoordsForRegion(
  regionCode: string,
  override?: Coords | null
): Promise<Coords> {
  if (override && Number.isFinite(override.lat) && Number.isFinite(override.lng)) {
    return override;
  }
  if (isPlazaCode(regionCode)) return plazaCoords();
  const legacy = getChannelByCode(regionCode);
  if (legacy) return { lat: legacy.lat, lng: legacy.lng };
  if (isBjdongCode(regionCode)) return coordsForBjdong(regionCode);
  return plazaCoords();
}

async function loadSearchLabels(): Promise<Map<string, string>> {
  if (searchLabelMap) return searchLabelMap;
  const raw = await fs.readFile(path.join(dataRoot, "search-index.json"), "utf8");
  const rows = JSON.parse(raw) as [string, string, string, string][];
  searchLabelMap = new Map();
  for (const [code, , label] of rows) {
    searchLabelMap.set(code, label);
  }
  return searchLabelMap;
}

async function loadSigunguLabels(): Promise<Map<string, string>> {
  if (sigunguLabelMap) return sigunguLabelMap;
  sigunguLabelMap = new Map();
  try {
    const raw = await fs.readFile(
      path.join(dataRoot, "sigungu-search-index.json"),
      "utf8"
    );
    const rows = JSON.parse(raw) as [string, string, string, string][];
    for (const [code, short, , sgg] of rows) {
      sigunguLabelMap.set(code, sgg ?? short.replace(/\s*전체$/, ""));
    }
  } catch {
    // optional index
  }
  return sigunguLabelMap;
}

/** `getRegionPlaceLabel`과 동일 — 읍·면·동 / 시·군·구 최종 단위 */
export async function resolveWeatherPlace(
  regionCode: string
): Promise<{ placeLabel: string }> {
  if (isPlazaCode(regionCode)) {
    return { placeLabel: "광장" };
  }

  const legacy = getChannelByCode(regionCode);
  if (legacy) {
    return { placeLabel: legacy.shortName };
  }

  if (isBjdongCode(regionCode)) {
    const [dongLabels, sggLabels] = await Promise.all([
      loadSearchLabels(),
      loadSigunguLabels(),
    ]);
    const direct = dongLabels.get(regionCode);
    if (direct) return { placeLabel: direct };

    const sigungu = toSigunguCode(regionCode);
    if (getBjdongLevel(regionCode) === "sigungu") {
      const sggLabel = sggLabels.get(regionCode) ?? sggLabels.get(sigungu);
      if (sggLabel) return { placeLabel: sggLabel };
    }

    return { placeLabel: regionCode };
  }

  return { placeLabel: regionCode };
}
