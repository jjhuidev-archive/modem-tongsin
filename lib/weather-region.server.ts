import fs from "node:fs/promises";
import path from "node:path";
import { getBjdongLevel, isBjdongCode, isPlazaCode } from "./bjdong-code";
import {
  CHANNELS,
  DEFAULT_REGION_CODE,
  getChannelByCode,
} from "./regions-gps";

type Coords = { lat: number; lng: number };

let legacyToBjdong: Record<string, string> | null = null;
let bjdongToLegacy: Map<string, string> | null = null;
let searchLabelMap: Map<string, string> | null = null;

const dataRoot = path.join(process.cwd(), "public/data/bjdong");

async function loadLegacyMap(): Promise<Record<string, string>> {
  if (legacyToBjdong) return legacyToBjdong;
  const raw = await fs.readFile(
    path.join(dataRoot, "legacy-gps-map.json"),
    "utf8"
  );
  legacyToBjdong = JSON.parse(raw) as Record<string, string>;
  return legacyToBjdong;
}

async function getBjdongToLegacy(): Promise<Map<string, string>> {
  if (bjdongToLegacy) return bjdongToLegacy;
  const map = await loadLegacyMap();
  bjdongToLegacy = new Map();
  for (const [legacy, bjdong] of Object.entries(map)) {
    const sigungu = toSigunguCode(bjdong);
    if (!bjdongToLegacy.has(sigungu)) bjdongToLegacy.set(sigungu, legacy);
    if (!bjdongToLegacy.has(bjdong)) bjdongToLegacy.set(bjdong, legacy);
  }
  return bjdongToLegacy;
}

function toSigunguCode(code: string): string {
  return `${code.slice(0, 5)}00000`;
}

function plazaCoords(): Coords {
  const plaza = getChannelByCode(DEFAULT_REGION_CODE) ?? CHANNELS[0];
  return { lat: plaza.lat, lng: plaza.lng };
}

async function coordsForBjdong(code: string): Promise<Coords> {
  const rev = await getBjdongToLegacy();
  const sigungu = toSigunguCode(code);
  const legacy =
    rev.get(code) ?? rev.get(sigungu) ?? findLegacyBySigunguPrefix(code, rev);
  if (legacy) {
    const ch = getChannelByCode(legacy);
    if (ch) return { lat: ch.lat, lng: ch.lng };
  }
  return plazaCoords();
}

function findLegacyBySigunguPrefix(
  code: string,
  rev: Map<string, string>
): string | undefined {
  const prefix = code.slice(0, 5);
  for (const [bjdong, legacy] of rev.entries()) {
    if (bjdong.startsWith(prefix)) return legacy;
  }
  return undefined;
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

function newsQueryFromLabel(label: string, code: string): string {
  const parts = label.trim().split(/\s+/);
  if (isBjdongCode(code)) {
    const level = getBjdongLevel(code);
    if (level === "sido" && parts[0]) return `${parts[0]} 날씨`;
    if (parts.length >= 2) {
      const local = parts[parts.length - 1];
      return `${local} 날씨`;
    }
  }
  if (parts.length >= 1) return `${parts[0]} 날씨`;
  return "한국 날씨";
}

export async function resolveWeatherPlace(
  regionCode: string
): Promise<{ placeLabel: string; newsQuery: string }> {
  if (isPlazaCode(regionCode)) {
    return { placeLabel: "전국(광장)", newsQuery: "한국 날씨" };
  }
  const legacy = getChannelByCode(regionCode);
  if (legacy) {
    return {
      placeLabel: legacy.shortName,
      newsQuery: newsQueryFromLabel(legacy.label, regionCode),
    };
  }
  if (isBjdongCode(regionCode)) {
    const labels = await loadSearchLabels();
    const sigungu = toSigunguCode(regionCode);
    const rev = await getBjdongToLegacy();
    const legacy =
      rev.get(regionCode) ??
      rev.get(sigungu) ??
      findLegacyBySigunguPrefix(regionCode, rev);
    const legacyCh = legacy ? getChannelByCode(legacy) : undefined;

    const label =
      labels.get(regionCode) ??
      labels.get(sigungu) ??
      legacyCh?.label ??
      regionCode;

    const short =
      legacyCh?.shortName ??
      label.split(/\s+/).slice(-1)[0] ??
      label;

    return {
      placeLabel: short,
      newsQuery: legacyCh
        ? newsQueryFromLabel(legacyCh.label, regionCode)
        : newsQueryFromLabel(label, regionCode),
    };
  }
  return { placeLabel: regionCode, newsQuery: "한국 날씨" };
}