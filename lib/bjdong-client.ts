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
let sigunguSearchPromise: Promise<SearchRow[]> | null = null;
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

async function loadSigunguSearchIndex(): Promise<SearchRow[]> {
  if (!sigunguSearchPromise) {
    sigunguSearchPromise = fetch("/data/bjdong/sigungu-search-index.json")
      .then((r) => (r.ok ? r.json() : []) as Promise<SearchRow[]>)
      .catch(() => [] as SearchRow[]);
  }
  return sigunguSearchPromise;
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
      const sggRows = await loadSigunguSearchIndex();
      const sggHit = sggRows.find((r) => r[0] === code);
      const label = sggHit?.[2] ?? (await findSigunguFullName(code));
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

/** 날씨 등 UI — 읍·면·동(또는 시·군·구) 최종 단위만 */
export async function getRegionPlaceLabel(code: string): Promise<string> {
  if (isPlazaCode(code)) return "광장";

  if (isBjdongCode(code)) {
    const rows = await loadSearchIndex();
    const hit = rows.find((r) => r[0] === code);
    if (hit) return hit[2];

    if (getBjdongLevel(code) === "sigungu") {
      const sggRows = await loadSigunguSearchIndex();
      const sggHit = sggRows.find((r) => r[0] === code);
      if (sggHit) return sggHit[3] ?? sggHit[1].replace(/\s*전체$/, "");
    }

    const sido = sidoCodeFromBjdong(code);
    await loadSidoFile(sido);
    const full = labelCache.get(code);
    if (full) {
      const tail = full.split(/\s+/).pop();
      if (tail) return tail;
    }
  }

  return getChannelByCode(code)?.shortName ?? "…";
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

  const [rows, sggRows] = await Promise.all([
    loadSearchIndex(),
    loadSigunguSearchIndex(),
  ]);
  const out: { code: string; shortLabel: string; label: string }[] = [];
  const seen = new Set<string>();

  const tryRow = (code: string, shortLabel: string, label: string) => {
    if (seen.has(code)) return;
    if (
      !shortLabel.toLowerCase().includes(q) &&
      !label.toLowerCase().includes(q) &&
      !code.includes(q)
    ) {
      return;
    }
    seen.add(code);
    out.push({ code, shortLabel, label });
  };

  for (const [code, shortLabel, label] of sggRows) {
    tryRow(code, shortLabel, label);
    if (out.length >= limit) return out;
  }
  for (const [code, shortLabel, label] of rows) {
    tryRow(code, shortLabel, label);
    if (out.length >= limit) break;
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