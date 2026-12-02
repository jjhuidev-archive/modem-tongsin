"use client";

import {
  getBjdongLevel,
  isBjdongCode,
  isPlazaCode,
  PLAZA_REGION_CODE,
  sidoCodeFromBjdong,
} from "./bjdong-code";
import { getChannelByCode } from "./regions-gps";

type SearchRow = [string, string, string, string];

export type BjdongIndex = {
  meta: {
    source: string;
    regionCodeFormat: string;
    builtAt: string;
    dongCount: number;
  };
  sidos: { code: string; name: string; file: string; dongCount: number }[];
};

export type BjdongDong = {
  code: string;
  name: string;
  label: string;
  shortLabel: string;
};

export type BjdongSidoFile = {
  sido: string;
  name: string;
  sigungu: {
    code: string;
    name: string;
    fullName: string;
    dongs: BjdongDong[];
  }[];
};

let indexPromise: Promise<BjdongIndex> | null = null;
let searchPromise: Promise<SearchRow[]> | null = null;
let legacyGpsPromise: Promise<Record<string, string>> | null = null;
const sidoCache = new Map<string, BjdongSidoFile>();
const labelCache = new Map<string, string>();

async function loadIndex(): Promise<BjdongIndex> {
  if (!indexPromise) {
    indexPromise = fetch("/data/bjdong/index.json").then((r) => {
      if (!r.ok) throw new Error("법정동 인덱스 로드 실패");
      return r.json() as Promise<BjdongIndex>;
    });
  }
  return indexPromise;
}

async function loadSearchIndex(): Promise<SearchRow[]> {
  if (!searchPromise) {
    searchPromise = fetch("/data/bjdong/search-index.json").then((r) => {
      if (!r.ok) throw new Error("법정동 검색 인덱스 로드 실패");
      return r.json() as Promise<SearchRow[]>;
    });
  }
  return searchPromise;
}

async function loadLegacyGpsMap(): Promise<Record<string, string>> {
  if (!legacyGpsPromise) {
    legacyGpsPromise = fetch("/data/bjdong/legacy-gps-map.json")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})) as Promise<Record<string, string>>;
  }
  return legacyGpsPromise;
}

export async function loadSidoFile(sido: string): Promise<BjdongSidoFile> {
  const cached = sidoCache.get(sido);
  if (cached) return cached;

  const index = await loadIndex();
  const meta = index.sidos.find((s) => s.code === sido);
  if (!meta) throw new Error(`시도 데이터 없음: ${sido}`);

  const data = (await fetch(`/data/bjdong/${meta.file}`).then((r) =>
    r.json()
  )) as BjdongSidoFile;
  sidoCache.set(sido, data);
  for (const sgg of data.sigungu) {
    labelCache.set(sgg.code, sgg.fullName);
    for (const d of sgg.dongs) {
      labelCache.set(d.code, d.label);
    }
  }
  return data;
}

export async function getRegionLabel(code: string): Promise<string> {
  if (isPlazaCode(code)) return "전체 광장";

  const cached = labelCache.get(code);
  if (cached) return cached;

  if (isBjdongCode(code)) {
    const rows = await loadSearchIndex();
    const hit = rows.find((r) => r[0] === code);
    if (hit) {
      const label = hit[2];
      labelCache.set(code, label);
      return label;
    }
    if (getBjdongLevel(code) === "sigungu") {
      const label = await findSigunguFullName(code);
      labelCache.set(code, label);
      return label;
    }
    const sido = sidoCodeFromBjdong(code);
    await loadSidoFile(sido);
    return labelCache.get(code) ?? code;
  }

  return getChannelByCode(code)?.label ?? code;
}

async function findSigunguFullName(code: string): Promise<string> {
  const sido = sidoCodeFromBjdong(code);
  const file = await loadSidoFile(sido);
  const sgg = file.sigungu.find((s) => s.code === code);
  return sgg?.fullName ?? code;
}

export async function getRegionShortName(code: string): Promise<string> {
  if (isPlazaCode(code)) return "광장";
  if (isBjdongCode(code)) {
    const rows = await loadSearchIndex();
    const hit = rows.find((r) => r[0] === code);
    if (hit) {
      const leg = hit[2].split(/\s+/).pop() ?? hit[1];
      return leg.replace(/읍|면|동$/, "").slice(0, 6) || leg.slice(0, 6);
    }
  }
  return getChannelByCode(code)?.shortName ?? "익명";
}

export async function searchBjdong(
  query: string,
  limit = 20
): Promise<{ code: string; shortLabel: string; label: string }[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 1) return [];

  const rows = await loadSearchIndex();
  const out: { code: string; shortLabel: string; label: string }[] = [];

  for (const [code, shortLabel, label] of rows) {
    if (
      shortLabel.toLowerCase().includes(q) ||
      label.toLowerCase().includes(q) ||
      code.includes(q)
    ) {
      out.push({ code, shortLabel, label });
      if (out.length >= limit) break;
    }
  }
  return out;
}

export async function mapLegacyGpsToBjdong(legacyCode: string): Promise<string> {
  if (legacyCode === PLAZA_REGION_CODE) return PLAZA_REGION_CODE;
  const map = await loadLegacyGpsMap();
  return map[legacyCode] ?? PLAZA_REGION_CODE;
}

export { PLAZA_REGION_CODE };
export { loadIndex as loadBjdongIndex };