#!/usr/bin/env node
/**
 * 법정동 읍·면·동 중심 좌표 → public/data/bjdong/dong-gps/{sido}.json
 *
 * 좌표 출처: Guk0/KoreanAddressJson address2.json (카카오 로컬 기반 중심점)
 * https://github.com/Guk0/KoreanAddressJson
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const bjdongDir = path.join(root, "public/data/bjdong");
const outDir = path.join(bjdongDir, "dong-gps");
const sourcePath = path.join(root, "data/source/address2.json");
const ADDRESS_URL =
  "https://raw.githubusercontent.com/Guk0/KoreanAddressJson/master/address2.json";

/** bjdong 시도명 → address2.json 최상위 키 */
const SIDO_ADDRESS_KEY = {
  강원특별자치도: "강원도",
  전북특별자치도: "전라북도",
  전남광주통합특별시: "전라남도",
};

async function ensureAddressSource() {
  if (fs.existsSync(sourcePath)) return;
  fs.mkdirSync(path.dirname(sourcePath), { recursive: true });
  console.log("address2.json 다운로드…");
  const res = await fetch(ADDRESS_URL);
  if (!res.ok) {
    throw new Error(`address2.json 다운로드 실패: ${res.status}`);
  }
  fs.writeFileSync(sourcePath, Buffer.from(await res.arrayBuffer()));
}

function resolveSggNode(sidoNode, sgg) {
  if (!sidoNode?.children) return null;
  if (sidoNode.children[sgg.name]) return sidoNode.children[sgg.name];

  const base = sgg.name.replace(/\s+(소사|오정|원미)구$/, "시");
  for (const [name, node] of Object.entries(sidoNode.children)) {
    if (name === base || name.startsWith(base)) return node;
    if (node.children?.[sgg.name.replace(/^[^\s]+\s+/, "")]) {
      return { children: { [sgg.name.split(/\s+/).pop()]: node.children[sgg.name.split(/\s+/).pop()] } };
    }
  }
  const short = sgg.name.split(/\s+/).pop();
  for (const node of Object.values(sidoNode.children)) {
    if (node.children?.[short]) return node;
  }
  return null;
}

function roundCoord(n) {
  return Math.round(n * 1e5) / 1e5;
}

function main() {
  const address = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
  const index = JSON.parse(fs.readFileSync(path.join(bjdongDir, "index.json"), "utf8"));

  fs.mkdirSync(outDir, { recursive: true });

  let matched = 0;
  let total = 0;

  for (const meta of index.sidos) {
    const sidoFile = JSON.parse(
      fs.readFileSync(path.join(bjdongDir, meta.file), "utf8")
    );
    const addressKey = SIDO_ADDRESS_KEY[sidoFile.name] ?? sidoFile.name;
    const sidoNode = address[addressKey];

    const out = {};
    for (const sgg of sidoFile.sigungu) {
      const sggNode = sidoNode ? resolveSggNode(sidoNode, sgg) : null;
      for (const d of sgg.dongs) {
        total++;
        const raw = sggNode?.children?.[d.name];
        if (!raw?.lat || !raw?.lng) continue;
        out[d.code] = [roundCoord(Number(raw.lat)), roundCoord(Number(raw.lng))];
        matched++;
      }
    }

    fs.writeFileSync(path.join(outDir, `${meta.code}.json`), JSON.stringify(out));
    console.log(`  dong-gps/${meta.code}.json: ${Object.keys(out).length}건`);
  }

  const metaOut = {
    source: "Guk0/KoreanAddressJson address2.json (읍·면·동 중심 좌표)",
    matched,
    total,
    builtAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(outDir, "meta.json"), JSON.stringify(metaOut, null, 2));
  console.log(`완료: 좌표 ${matched}/${total} (${((matched / total) * 100).toFixed(1)}%)`);
}

await ensureAddressSource();
main();