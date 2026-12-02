"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Composer } from "./Composer";
import { PostRow } from "./PostRow";
import {
  getReportedPostIds,
  loadOrCreateSession,
  markPostReported,
  saveSession,
  updateNickname,
  type ClientSession,
} from "@/lib/client-session";
import { validateNickname } from "@/lib/validation";
import { ChannelPicker, useRegionLabel } from "./ChannelPicker";
import { RandomNicknameModal } from "./RandomNicknameModal";
import { useRetroModal } from "./RetroModal";
import { mapLegacyGpsToBjdong } from "@/lib/bjdong-client";
import {
  DEFAULT_REGION_CODE,
  resolveRegionFromCoords,
} from "@/lib/regions-gps";
import type { Post } from "@/lib/types";
import { trimNewsTitle } from "@/lib/weather-news-filter";
import type { WeatherHeadline } from "@/lib/weather-types";
import styles from "@/styles/retro.module.css";

const ASCII_TITLE = `╔══════════════════════════════════════╗
║  MODEM-TONGSIN  v1.0  [BBS/CHAT]     ║
║  위치기반 휘발성 익명 채널 — 90s BBS  ║
╚══════════════════════════════════════╝`;

type ThemeMode = "classic" | "terminal";

export function ModemApp({ useMock }: { useMock: boolean }) {
  const [regionCode, setRegionCode] = useState(DEFAULT_REGION_CODE);
  const [session, setSession] = useState<ClientSession | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const [theme, setTheme] = useState<ThemeMode>("classic");
  const [geoHint, setGeoHint] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState("");
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [idEditing, setIdEditing] = useState(false);
  const [randomModalOpen, setRandomModalOpen] = useState(false);
  const [weatherLine, setWeatherLine] = useState<string | null>(null);
  const [weatherPlace, setWeatherPlace] = useState<string | null>(null);
  const [weatherNews, setWeatherNews] = useState<WeatherHeadline[]>([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherCoords, setWeatherCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const idInputRef = useRef<HTMLInputElement>(null);
  const weatherFetchSeq = useRef(0);

  const channelLabel = useRegionLabel(regionCode);
  const { confirm: retroConfirm, alert: retroAlert, ModalHost } = useRetroModal();

  useEffect(() => {
    if (session) {
      setNicknameDraft(session.nickname);
      setIdEditing(false);
    }
  }, [session?.token]);

  useEffect(() => {
    if (idEditing) idInputRef.current?.focus();
  }, [idEditing]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const s = loadOrCreateSession(regionCode);
    setSession(s);
    setReported(getReportedPostIds());
  }, [regionCode]);

  const fetchPosts = useCallback(
    async (cursor?: string | null, append = false) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ region_code: regionCode });
        if (cursor) params.set("cursor", cursor);
        const res = await fetch(`/api/posts?${params.toString()}`);
        const data = (await res.json()) as {
          posts?: Post[];
          nextCursor?: string | null;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error ?? "목록 조회 실패");
        setPosts((prev) =>
          append ? [...prev, ...(data.posts ?? [])] : data.posts ?? []
        );
        setNextCursor(data.nextCursor ?? null);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    },
    [regionCode]
  );

  useEffect(() => {
    void fetchPosts();
  }, [fetchPosts]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "F5") {
        e.preventDefault();
        void fetchPosts();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fetchPosts]);

  async function handleSubmit(body: string): Promise<string | null> {
    if (!session) return "세션을 불러오는 중입니다.";

    if (idEditing && nicknameDraft.trim() !== session.nickname) {
      const msg = "닉네임을 [적용]한 뒤 전송해 주세요.";
      setNicknameError(msg);
      return msg;
    }

    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        region_code: regionCode,
        author_nickname: session.nickname,
        session_token: session.token,
        body,
      }),
    });

    const data = (await res.json()) as { error?: string };
    if (!res.ok) return data.error ?? "전송 실패";
    await fetchPosts();
    return null;
  }

  async function handleReport(postId: string) {
    if (!session) return;
    if (reported.has(postId)) return;

    setReportingId(postId);
    try {
      const res = await fetch(`/api/posts/${postId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_token: session.token }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        await retroAlert(data.error ?? "신고 실패", {
          title: "MODEM — 신고",
        });
        return;
      }
      markPostReported(postId);
      setReported(getReportedPostIds());
      await fetchPosts();
    } finally {
      setReportingId(null);
    }
  }

  function startIdEdit() {
    if (!session) return;
    setNicknameDraft(session.nickname);
    setNicknameError(null);
    setIdEditing(true);
  }

  async function applyNickname() {
    if (!session) return;
    const trimmed = nicknameDraft.trim();
    const result = validateNickname(trimmed);
    if (!result.ok) {
      setNicknameError(result.message);
      return;
    }

    const ok = await retroConfirm(
      `┌─────────────────────────────┐\n│  닉네임 변경 확인             │\n└─────────────────────────────┘\n\n  ▶ "${trimmed}"\n\n  적용하시겠습니까?\n  (적용 후 일반 텍스트로 표시됩니다.)`,
      { title: "C:\\MODEM\\NICKNAME.EXE", confirmLabel: "적용(Y)" }
    );
    if (!ok) return;

    setNicknameError(null);
    const next = updateNickname(session, trimmed);
    setSession(next);
    setNicknameDraft(next.nickname);
    setIdEditing(false);
  }

  function toggleIdEditOrApply() {
    if (idEditing) void applyNickname();
    else startIdEdit();
  }

  function openRandomNicknameModal() {
    if (!session || idEditing) return;
    setRandomModalOpen(true);
  }

  function applyRandomNickname(nickname: string) {
    if (!session) return;
    const next = updateNickname(session, nickname);
    setSession(next);
    setNicknameDraft(next.nickname);
    setNicknameError(null);
    setIdEditing(false);
  }

  const onChannelChange = useCallback((code: string, keepGeoCoords = false) => {
    if (!keepGeoCoords) setWeatherCoords(null);
    setRegionCode(code);
    const s = loadOrCreateSession(code);
    saveSession(s);
    setSession(s);
  }, []);

  const fetchWeather = useCallback(async () => {
    const seq = ++weatherFetchSeq.current;
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const params = new URLSearchParams({ region_code: regionCode });
      if (weatherCoords) {
        params.set("lat", String(weatherCoords.lat));
        params.set("lng", String(weatherCoords.lng));
      }
      const res = await fetch(`/api/weather?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        line?: string;
        place?: string;
        news?: WeatherHeadline[];
        error?: string;
      };
      if (seq !== weatherFetchSeq.current) return;
      if (!res.ok) throw new Error(data.error ?? "날씨 조회 실패");
      setWeatherLine(data.line ?? null);
      setWeatherPlace(data.place ?? null);
      setWeatherNews(data.news ?? []);
    } catch (e) {
      if (seq !== weatherFetchSeq.current) return;
      setWeatherLine(null);
      setWeatherPlace(null);
      setWeatherNews([]);
      setWeatherError(e instanceof Error ? e.message : "날씨 조회 실패");
    } finally {
      if (seq === weatherFetchSeq.current) {
        setWeatherLoading(false);
      }
    }
  }, [regionCode, weatherCoords]);

  const fetchWeatherRef = useRef(fetchWeather);
  fetchWeatherRef.current = fetchWeather;

  useEffect(() => {
    void fetchWeatherRef.current();
  }, [regionCode, weatherCoords]);

  const requestMyLocation = useCallback(
    (fresh: boolean) => {
      if (!navigator.geolocation) {
        setGeoHint("이 브라우저는 위치 조회를 지원하지 않습니다.");
        return;
      }
      if (geoLoading) return;

      setGeoLoading(true);
      setGeoHint("위치 확인 중… (좌표는 이 기기 안에서만 사용됩니다)");

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const legacy = resolveRegionFromCoords(
              pos.coords.latitude,
              pos.coords.longitude
            );
            const code = await mapLegacyGpsToBjdong(legacy);
            setWeatherCoords({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            });
            onChannelChange(code, true);
            setGeoHint(
              /^\d{10}$/.test(code)
                ? "내 위치 → 시·군·구 법정동코드로 연결됨. 읍·면·동은 검색·선택으로 좁혀 주세요. (좌표 미전송)"
                : "가까운 시·군·구를 찾지 못했습니다. 법정동 검색으로 채널을 선택하세요."
            );
          } finally {
            setGeoLoading(false);
          }
        },
        (err) => {
          setGeoLoading(false);
          if (err.code === err.PERMISSION_DENIED) {
            setGeoHint(
              "위치 권한 없음 — 법정동 검색 또는 [내 위치 조회]로 다시 시도하세요."
            );
            return;
          }
          if (err.code === err.TIMEOUT) {
            setGeoHint("위치 조회 시간이 초과되었습니다. 다시 시도해 주세요.");
            return;
          }
          setGeoHint("위치를 가져오지 못했습니다. 채널을 직접 선택해 주세요.");
        },
        {
          enableHighAccuracy: false,
          timeout: fresh ? 12_000 : 8_000,
          maximumAge: fresh ? 0 : 300_000,
        }
      );
    },
    [geoLoading, onChannelChange]
  );

  const handleLocateMe = useCallback(() => {
    requestMyLocation(true);
  }, [requestMyLocation]);

  const requestMyLocationRef = useRef(requestMyLocation);
  requestMyLocationRef.current = requestMyLocation;

  useEffect(() => {
    requestMyLocationRef.current(false);
  }, []);

  return (
    <>
      {ModalHost}
      <RandomNicknameModal
        open={randomModalOpen}
        regionCode={regionCode}
        onClose={() => setRandomModalOpen(false)}
        onApply={applyRandomNickname}
      />
      <div className={styles.shell}>

      <header>
        <div className={styles.titleBar}>
          <span>MODEM-TONGSIN.EXE</span>
          <div className={styles.titleBarButtons} aria-hidden>
            <span className={styles.titleBtn} />
            <span className={styles.titleBtn} />
            <span className={styles.titleBtn} />
          </div>
        </div>
        <pre className={styles.ascii}>{ASCII_TITLE}</pre>
      </header>
      <section className={styles.panel}>
        <div className={styles.statusLine}>
          <span>
            CH=<strong>{channelLabel}</strong>
          </span>
          <ChannelPicker value={regionCode} onChange={onChannelChange} />
          {useMock ? (
            <span className={styles.mockBadge}>MOCK DB</span>
          ) : null}
          <button
            type="button"
            className={styles.inlineBtn}
            onClick={handleLocateMe}
            disabled={geoLoading}
          >
            {geoLoading ? "[위치 확인중…]" : "[내 위치 조회]"}
          </button>
          <button
            type="button"
            className={styles.inlineBtn}
            onClick={() => void fetchPosts()}
            disabled={loading}
          >
            [새로고침(F5)]
          </button>
          <button
            type="button"
            className={styles.inlineBtn}
            onClick={() => void fetchWeather()}
            disabled={weatherLoading}
          >
            {weatherLoading ? "[날씨 갱신중…]" : "[날씨 갱신]"}
          </button>
          <button
            type="button"
            className={styles.inlineBtn}
            onClick={() =>
              setTheme((t) => (t === "classic" ? "terminal" : "classic"))
            }
          >
            [테마:{theme === "classic" ? "클래식" : "터미널"}]
          </button>
        </div>
        {weatherLoading && !weatherLine ? (
          <p className={styles.weatherLine}>WX=날씨·뉴스 불러오는 중…</p>
        ) : null}
        {weatherError ? (
          <p className={styles.weatherLine} style={{ color: "var(--accent-pink)" }}>
            WX=! {weatherError}
          </p>
        ) : null}
        {weatherLine ? (
          <p className={styles.weatherLine}>
            WX=<strong>{weatherPlace ?? channelLabel}</strong> {weatherLine}
          </p>
        ) : null}
        {weatherNews.length > 0 ? (
          <div className={styles.weatherNews}>
            <div className={styles.weatherNewsTitle}>── 날씨 뉴스 ──</div>
            <ul className={styles.weatherNewsList}>
              {weatherNews.map((item, i) => (
                <li key={`${item.url}-${i}`}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.weatherNewsLink}
                    title={item.title}
                  >
                    {trimNewsTitle(item.title)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {!weatherLoading &&
        weatherLine &&
        weatherNews.length === 0 &&
        !weatherError ? (
          <p className={styles.weatherNewsEmpty}>
            날씨 뉴스를 불러오지 못했습니다. [날씨 갱신]을 눌러 주세요.
          </p>
        ) : null}
        {geoHint ? (
          <p className={styles.footerNote} style={{ marginTop: 4 }}>
            {geoHint}
          </p>
        ) : null}
      </section>

      <section className={`${styles.panel} ${styles.chatZone}`}>
        <div className={styles.idRow}>
          <span className={styles.idLabel}>ID=</span>
          {idEditing ? (
            <input
              ref={idInputRef}
              className={styles.idInput}
              type="text"
              value={nicknameDraft}
              onChange={(e) => {
                setNicknameDraft(e.target.value);
                setNicknameError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void applyNickname();
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  if (session) {
                    setNicknameDraft(session.nickname);
                    setIdEditing(false);
                    setNicknameError(null);
                  }
                }
              }}
              disabled={!session}
              maxLength={24}
              spellCheck={false}
              autoComplete="off"
              aria-label="익명 닉네임 편집"
            />
          ) : (
            <span className={styles.idDisplay}>
              {session?.nickname ?? "…"}
            </span>
          )}
          <button
            type="button"
            className={styles.inlineBtn}
            onClick={toggleIdEditOrApply}
            disabled={!session}
          >
            {idEditing ? "[적용]" : "[편집]"}
          </button>
          <button
            type="button"
            className={styles.inlineBtn}
            onClick={openRandomNicknameModal}
            disabled={!session || idEditing}
            title={idEditing ? "편집을 마친 뒤 사용하세요" : undefined}
          >
            [랜덤]
          </button>
        </div>
        {nicknameError ? (
          <p className={styles.error}>! {nicknameError}</p>
        ) : null}

        <div className={styles.feedHeader} style={{ marginTop: 12 }}>
          ── {channelLabel} 피드 ({posts.length}건 표시) ──
        </div>
        {posts.length === 0 && !loading ? (
          <p className={styles.empty}>
            아직 글이 없습니다. 첫 메시지를 남겨 보세요.
          </p>
        ) : (
          <ul className={styles.postList}>
            {posts.map((post, i) => (
              <PostRow
                key={post.id}
                post={post}
                index={i + 1}
                reported={reported.has(post.id)}
                reporting={reportingId === post.id}
                onReport={handleReport}
              />
            ))}
          </ul>
        )}
        {nextCursor ? (
          <div style={{ marginTop: 10, textAlign: "center" }}>
            <button
              type="button"
              className={styles.inlineBtn}
              disabled={loading}
              onClick={() => void fetchPosts(nextCursor, true)}
            >
              [더 보기]
            </button>
          </div>
        ) : null}

        <Composer onSubmit={handleSubmit} disabled={!session} />        
      </section>

      

      <p className={styles.footerNote}>
        ※ 자동 폴링 없음 · F5 또는 [새로고침]으로 갱신 · GPS 좌표는 브라우저 안에서만
        채널 코드로 변환됩니다.
      </p>
    </div>
    </>
  );
}