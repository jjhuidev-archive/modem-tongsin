"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getRegionLabel,
  loadBjdongIndex,
  loadSidoFile,
  PLAZA_REGION_CODE,
  searchBjdong,
  type BjdongSidoFile,
} from "@/lib/bjdong-client";
import { isBjdongCode } from "@/lib/bjdong-code";
import styles from "@/styles/retro.module.css";

interface ChannelPickerProps {
  value: string;
  onChange: (code: string) => void;
}

export function ChannelPicker({ value, onChange }: ChannelPickerProps) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<
    { code: string; shortLabel: string; label: string }[]
  >([]);
  const [sido, setSido] = useState("11");
  const [sggCode, setSggCode] = useState("");
  const [sidoFile, setSidoFile] = useState<BjdongSidoFile | null>(null);
  const [sidos, setSidos] = useState<
    { code: string; name: string; dongCount: number }[]
  >([]);
  /** 전체 광장일 때도 시·군·구·동 셀렉트를 펼치기 위한 플래그 */
  const [cascadeOpen, setCascadeOpen] = useState(false);

  useEffect(() => {
    void loadBjdongIndex().then((idx) => setSidos(idx.sidos));
  }, []);

  useEffect(() => {
    if (value === PLAZA_REGION_CODE) {
      setCascadeOpen(false);
      return;
    }
    if (!isBjdongCode(value)) return;
    setCascadeOpen(true);
    const s = value.slice(0, 2);
    setSido(s);
    const sgg = `${value.slice(0, 5)}00000`;
    setSggCode(sgg);
  }, [value]);

  useEffect(() => {
    let cancelled = false;
    void loadSidoFile(sido).then((f) => {
      if (!cancelled) setSidoFile(f);
    });
    return () => {
      cancelled = true;
    };
  }, [sido]);

  const runSearch = useCallback(async (q: string) => {
    if (q.trim().length < 1) {
      setHits([]);
      return;
    }
    setHits(await searchBjdong(q, 15));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void runSearch(query), 200);
    return () => clearTimeout(t);
  }, [query, runSearch]);

  const dongs =
    sidoFile?.sigungu.find((s) => s.code === sggCode)?.dongs ?? [];

  const showCascade =
    value !== PLAZA_REGION_CODE ||
    (cascadeOpen && sidoFile !== null);

  const sidoSelectValue =
    value === PLAZA_REGION_CODE && !cascadeOpen ? PLAZA_REGION_CODE : sido;

  return (
    <div className={styles.channelPicker}>
      <label className={styles.channelPickerBlock}>
        <span className={styles.channelPickerLabel}>법정동 검색</span>
        <input
          className={styles.channelSearch}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="동·읍·면 이름 (예: 역삼동, 해운대)"
          autoComplete="off"
        />
      </label>
      {hits.length > 0 ? (
        <ul className={styles.channelHits}>
          {hits.map((h) => (
            <li key={h.code}>
              <button
                type="button"
                className={styles.channelHitBtn}
                onClick={() => {
                  onChange(h.code);
                  setQuery("");
                  setHits([]);
                }}
              >
                {h.shortLabel}{" "}
                <span className={styles.channelHitCode}>{h.code}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className={styles.channelCascade}>
        <select
          className={styles.select}
          value={sidoSelectValue}
          onChange={(e) => {
            const v = e.target.value;
            if (v === PLAZA_REGION_CODE) {
              setCascadeOpen(false);
              setSggCode("");
              onChange(PLAZA_REGION_CODE);
              return;
            }
            setSido(v);
            setSggCode("");
            setCascadeOpen(true);
          }}
        >
          <option value={PLAZA_REGION_CODE}>전체 광장</option>
          {sidos.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name} ({s.dongCount})
            </option>
          ))}
        </select>

        {showCascade && sidoFile ? (
          <>
            <select
              className={styles.select}
              value={sggCode}
              onChange={(e) => {
                const c = e.target.value;
                setSggCode(c);
                if (c) onChange(c);
              }}
            >
              <option value="">시·군·구 선택</option>
              {sidoFile.sigungu.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              className={styles.select}
              value={isBjdongCode(value) && value.slice(5, 8) !== "000" ? value : ""}
              onChange={(e) => {
                if (e.target.value) onChange(e.target.value);
              }}
            >
              <option value="">읍·면·동 선택</option>
              {dongs.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name}
                </option>
              ))}
            </select>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** 표시용 — 상위에서 async 로드 */
export function useRegionLabel(code: string): string {
  const [label, setLabel] = useState("…");
  useEffect(() => {
    let live = true;
    void getRegionLabel(code).then((l) => {
      if (live) setLabel(l);
    });
    return () => {
      live = false;
    };
  }, [code]);
  return label;
}