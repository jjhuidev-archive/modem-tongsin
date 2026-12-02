#!/usr/bin/env node
/**
 * 행정안전부 행정표준코드관리시스템 법정동코드 전체자료(TXT) → public/data/bjdong/*.json
 *
 * 소스: data/source/법정동코드_전체자료.txt
 * (행정표준코드관리시스템 code.go.kr → 법정동코드 → 전체자료 다운로드)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import iconv from "iconv-lite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const sourcePath = path.join(root, "data/source/법정동코드_전체자료.txt");
const outDir = path.join(root, "public/data/bjdong");

/** TXT 내 현존 시도(XX00000000) 행에서 자동 추출 */
function discoverSidoNames(lines) {
  const map = {};
  for (let i = 1; i < lines.length; i++) {
    const [code, name, status] = lines[i].split("\t");
    if (status !== "존재") continue;
    if (code.slice(2) === "00000000") {
      map[code.slice(0, 2)] = name;
    }
  }
  return map;
}

function shortLabel(fullName) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 3) {
    const sido = parts[0]
      .replace("특별자치도", "")
      .replace("특별자치시", "")
      .replace("특별시", "")
      .replace("광역시", "");
    return `${sido} ${parts[1]} ${parts[parts.length - 1]}`;
  }
  return fullName;
}

function legName(fullName) {
  const parts = fullName.trim().split(/\s+/);
  return parts[parts.length - 1] ?? fullName;
}

function parseRows() {
  const indexPath = path.join(outDir, "index.json");
  if (!fs.existsSync(sourcePath)) {
    if (fs.existsSync(indexPath)) {
      console.log("법정동 소스 TXT 없음 — 기존 public/data/bjdong 사용");
      process.exit(0);
    }
    throw new Error(
      `소스 파일이 없습니다: ${sourcePath}\n` +
        "npm run build:bjdong:fetch 또는 code.go.kr 전체자료를 넣어 주세요."
    );
  }

  const content = fs.readFileSync(sourcePath);
  const text = iconv.decode(content, "euc-kr");
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (!lines[0].includes("법정동코드")) {
    throw new Error("법정동코드 전체자료 형식이 아닙니다.");
  }

  const activeDongs = [];
  const activeSgg = [];

  for (let i = 1; i < lines.length; i++) {
    const [code, name, status] = lines[i].split("\t");
    if (!code || status !== "존재") continue;
    const umd = code.slice(5, 8);
    const sgg = code.slice(2, 5);
    const ri = code.slice(8, 10);
    if (ri === "00" && umd !== "000" && sgg !== "000") {
      activeDongs.push({ code, name, sido: code.slice(0, 2) });
    } else if (ri === "00" && umd === "000" && sgg !== "000") {
      activeSgg.push({ code, name, sido: code.slice(0, 2) });
    }
  }

  const sidoNames = discoverSidoNames(lines);
  return { activeDongs, activeSgg, sidoNames, lineCount: lines.length - 1 };
}

function buildSidoFiles(activeDongs, activeSgg, sidoNames) {
  fs.mkdirSync(outDir, { recursive: true });

  const sggBySido = new Map();
  for (const s of activeSgg) {
    if (!sggBySido.has(s.sido)) sggBySido.set(s.sido, []);
    sggBySido.get(s.sido).push(s);
  }

  const dongBySgg = new Map();
  for (const d of activeDongs) {
    const sggKey = d.code.slice(0, 5);
    if (!dongBySgg.has(sggKey)) dongBySgg.set(sggKey, []);
    dongBySgg.get(sggKey).push(d);
  }

  const indexSidos = [];
  const searchIndex = [];

  const sidoCodes = Object.keys(sidoNames).sort();
  for (const sido of sidoCodes) {
    const sidoName = sidoNames[sido];
    const sggs = (sggBySido.get(sido) ?? []).sort((a, b) =>
      a.name.localeCompare(b.name, "ko")
    );
    const sigungu = sggs.map((sgg) => {
      const sggKey = sgg.code.slice(0, 5);
      const sggShort = sgg.name.replace(/^[^\s]+\s+/, "");
      const dongs = (dongBySgg.get(sggKey) ?? [])
        .sort((a, b) => a.name.localeCompare(b.name, "ko"))
        .map((d) => {
          const entry = {
            code: d.code,
            name: legName(d.name),
            label: d.name,
            shortLabel: shortLabel(d.name),
          };
          searchIndex.push([
            d.code,
            entry.shortLabel,
            entry.name,
            sggShort,
          ]);
          return entry;
        });
      return {
        code: sgg.code,
        name: sggShort,
        fullName: sgg.name,
        dongs,
      };
    });

    const file = `${sido}.json`;
    fs.writeFileSync(
      path.join(outDir, file),
      JSON.stringify({ sido, name: sidoName, sigungu }),
      "utf8"
    );
    const dongCount = sigungu.reduce((n, s) => n + s.dongs.length, 0);
    indexSidos.push({ code: sido, name: sidoName, file, dongCount });
    console.log(`  ${file}: 시군구 ${sigungu.length}, 읍면동 ${dongCount}`);
  }

  const meta = {
    source: "행정안전부 행정표준코드관리시스템 법정동코드",
    regionCodeFormat: "10자리 법정동코드 (읍·면·동, 리코드 00)",
    builtAt: new Date().toISOString(),
    dongCount: activeDongs.length,
  };

  fs.writeFileSync(
    path.join(outDir, "index.json"),
    JSON.stringify({ meta, sidos: indexSidos }, null, 2),
    "utf8"
  );

  fs.writeFileSync(
    path.join(outDir, "search-index.json"),
    JSON.stringify(searchIndex),
    "utf8"
  );
}

function sigunguKeywordFromLabel(label) {
  const m = label.match(
    /(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)?\s*([가-힣]+(?:시|군|구))/
  );
  return m?.[1] ?? null;
}

function loadLegacyGpsHints() {
  const tsPath = path.join(root, "lib/regions-gps.ts");
  if (!fs.existsSync(tsPath)) return {};
  const ts = fs.readFileSync(tsPath, "utf8");
  const map = {};
  const blockRe =
    /region_code:\s*"([^"]+)"[\s\S]*?label:\s*"([^"]+)"/g;
  let m;
  while ((m = blockRe.exec(ts)) !== null) {
    if (m[1] === "KR-ALL-PLAZA") continue;
    const kw = sigunguKeywordFromLabel(m[2]);
    if (kw) map[m[1]] = kw;
  }
  return map;
}

function buildLegacyGpsMap(activeSgg) {
  const hints = loadLegacyGpsHints();
  const map = {};
  for (const [legacyCode, keyword] of Object.entries(hints)) {
    const match = activeSgg.find((s) => s.name.includes(keyword));
    if (match) map[legacyCode] = match.code;
  }
  fs.writeFileSync(
    path.join(outDir, "legacy-gps-map.json"),
    JSON.stringify(map, null, 2),
    "utf8"
  );
  console.log(`  legacy-gps-map: ${Object.keys(map).length}건`);
}

function main() {
  console.log("법정동코드 파싱…");
  const { activeDongs, activeSgg, sidoNames, lineCount } = parseRows();
  console.log(
    `  원본 ${lineCount}행 · 현행 읍면동 ${activeDongs.length} · 시군구 ${activeSgg.length} · 시도 ${Object.keys(sidoNames).length}`
  );
  buildSidoFiles(activeDongs, activeSgg, sidoNames);
  buildLegacyGpsMap(activeSgg);
  console.log("완료 → public/data/bjdong/");
}

main();