"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";
import {
  getRegionLabel,
  getRegionPlaceLabel,
  loadBjdongIndex,
  loadSidoFile,
  PLAZA_REGION_CODE,
  searchBjdong,
  type BjdongSidoFile,
} from "@/lib/bjdong-client";
import { getBjdongLevel, isBjdongCode } from "@/lib/bjdong-code";
import styles from "@/styles/retro.module.css";

interface ChannelPickerProps {
  value: string;
  onChange: (code: string) => void;
  searchInputRef?: RefObject<HTMLInputElement | null>;
}

export function ChannelPicker({
  value,
  onChange,
  searchInputRef,
}: ChannelPickerProps) {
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
  const [hitIndex, setHitIndex] = useState(-1);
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

  useEffect(() => {
    setHitIndex(hits.length > 0 ? 0 : -1);
  }, [hits]);

  const applyHit = useCallback(
    (code: string) => {
      onChange(code);
      setQuery("");
      setHits([]);
      setHitIndex(-1);
    },
    [onChange]
  );

  const commitFromCascade = useCallback(
    (code: string) => {
      onChange(code);
    },
    [onChange]
  );

  const dongs =
    sidoFile?.sigungu.find((s) => s.code === sggCode)?.dongs ?? [];

  const dongSelectValue =
    isBjdongCode(value) && getBjdongLevel(value) === "eupmyeondong"
      ? value
      : sggCode || "";

  const showCascade =
    value !== PLAZA_REGION_CODE ||
    (cascadeOpen && sidoFile !== null);

  const sidoSelectValue =
    value === PLAZA_REGION_CODE && !cascadeOpen ? PLAZA_REGION_CODE : sido;

  return (
    <div className={styles.channelPicker} data-channel-search>
      <label
        className={`${styles.channelPickerBlock}`}
        data-dos-row
        data-dos-cross="toolbar"
      >
        <span className={styles.channelPickerLabel}>법정동 검색</span>
        <input
          ref={searchInputRef}
          className={styles.channelSearch}
          data-dos-nav-item
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (hits.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHitIndex((i) => (i < hits.length - 1 ? i + 1 : 0));
              return;
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setHitIndex((i) => (i > 0 ? i - 1 : hits.length - 1));
              return;
            }
            if (e.key === "Enter" && hitIndex >= 0) {
              e.preventDefault();
              applyHit(hits[hitIndex]!.code);
              return;
            }
            if (e.key === "Escape") {
              e.preventDefault();
              setHits([]);
              setQuery("");
              setHitIndex(-1);
            }
          }}
          placeholder="동·읍·면 이름 (예: 역삼동, 해운대)  F2"
          autoComplete="off"
          aria-keyshortcuts="F2"
        />
      </label>
      <div className={styles.channelDivider}>------------------</div>

      {hits.length > 0 ? (
        <ul className={styles.channelHits} data-channel-hits>
          {hits.map((h, i) => (
            <li key={h.code} data-dos-row data-dos-cross="toolbar">
              <button
                type="button"
                data-dos-nav-item
                className={`${styles.channelHitBtn}${i === hitIndex ? ` ${styles.channelHitBtnActive}` : ""}`}
                onClick={() => applyHit(h.code)}
              >
                {h.shortLabel}{" "}
                <span className={styles.channelHitCode}>{h.code}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div
        className={styles.channelCascade}
        data-dos-row
        data-dos-cross="toolbar"
      >
          <select
            className={`${styles.select} ${styles.channelSearch}`}
            data-dos-nav-item
            value={sidoSelectValue}
            onChange={(e) => {
              const v = e.target.value;
              if (v === PLAZA_REGION_CODE) {
                setCascadeOpen(false);
                setSggCode("");
                commitFromCascade(PLAZA_REGION_CODE);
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
                className={`${styles.select} ${styles.channelSearch}`}
                data-dos-nav-item
                value={sggCode}
                onChange={(e) => {
                  const c = e.target.value;
                  setSggCode(c);
                  if (c) commitFromCascade(c);
                }}
              >
                <option value="">시·군·구 전체</option>
                {sidoFile.sigungu.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                className={`${styles.select} ${styles.channelSearch}`}
                data-dos-nav-item
                disabled={!sggCode}
                value={dongSelectValue}
                onChange={(e) => {
                  const c = e.target.value;
                  if (c) commitFromCascade(c);
                }}
              >
                <option value={sggCode || ""} disabled={!sggCode}>
                  읍·면·동 전체
                </option>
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

/** 날씨 패널 등 — 읍·면·동 / 시·군·구 최종 단위만 */
export function useRegionPlaceLabel(code: string): string {
  const [label, setLabel] = useState("…");
  useEffect(() => {
    let live = true;
    void getRegionPlaceLabel(code).then((l) => {
      if (live) setLabel(l);
    });
    return () => {
      live = false;
    };
  }, [code]);
  return label;
}