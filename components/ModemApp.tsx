"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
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
import type { DustGrade } from "@/lib/air-quality";
import type { WeatherHeadline } from "@/lib/weather-types";
import { WeatherPanel } from "./WeatherPanel";
import {
  focusAndSelect,
  focusTextareaAtCaret,
  handleDosArrowKey,
} from "@/lib/dos-keyboard";
import styles from "@/styles/retro.module.css";

type ThemeMode = "classic" | "terminal";

function sortPostsChronologically(posts: Post[]): Post[] {
  return [...posts].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

export function ModemApp({ useMock }: { useMock: boolean }) {
  const searchParams = useSearchParams();
  const showWeatherIconGallery = searchParams.get("wxicons") === "1";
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
  const [weatherCode, setWeatherCode] = useState<number | null>(null);
  const [weatherDustLine, setWeatherDustLine] = useState<string | null>(null);
  const [weatherDustGrade, setWeatherDustGrade] = useState<DustGrade | null>(
    null
  );
  const [weatherPlace, setWeatherPlace] = useState<string | null>(null);
  const [weatherNews, setWeatherNews] = useState<WeatherHeadline[]>([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherCoords, setWeatherCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const idInputRef = useRef<HTMLInputElement>(null);
  const channelSearchRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const weatherFetchSeq = useRef(0);
  const cmdEchoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [cmdEcho, setCmdEcho] = useState<string | null>(null);
  const [channelSidebarOpen, setChannelSidebarOpen] = useState(false);

  const channelLabel = useRegionLabel(regionCode);
  const {
    confirm: retroConfirm,
    alert: retroAlert,
    ModalHost,
    modalOpen: retroModalOpen,
  } = useRetroModal();

  const flashCmd = useCallback((msg: string) => {
    setCmdEcho(msg);
    if (cmdEchoTimer.current) clearTimeout(cmdEchoTimer.current);
    cmdEchoTimer.current = setTimeout(() => setCmdEcho(null), 2800);
  }, []);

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
    if (retroModalOpen || randomModalOpen || idEditing || !session) return;
    const id = requestAnimationFrame(() => {
      focusTextareaAtCaret(composerRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [session, retroModalOpen, randomModalOpen, idEditing]);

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
        const batch = sortPostsChronologically(data.posts ?? []);
        setPosts((prev) => (append ? [...batch, ...prev] : batch));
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
    return () => {
      if (cmdEchoTimer.current) clearTimeout(cmdEchoTimer.current);
    };
  }, []);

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

    if (trimmed === session.nickname) {
      setNicknameError(null);
      setIdEditing(false);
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
      params.set("_", String(Date.now()));
      const res = await fetch(`/api/weather?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        line?: string;
        place?: string;
        news?: WeatherHeadline[];
        weatherCode?: number;
        dustLine?: string | null;
        dustGrade?: DustGrade | null;
        error?: string;
      };
      if (seq !== weatherFetchSeq.current) return;
      if (!res.ok) throw new Error(data.error ?? "날씨 조회 실패");
      setWeatherLine(data.line ?? null);
      setWeatherCode(
        typeof data.weatherCode === "number" ? data.weatherCode : null
      );
      setWeatherDustLine(data.dustLine ?? null);
      setWeatherDustGrade(data.dustGrade ?? null);
      setWeatherPlace(data.place ?? null);
      setWeatherNews(data.news ?? []);
    } catch (e) {
      if (seq !== weatherFetchSeq.current) return;
      setWeatherLine(null);
      setWeatherCode(null);
      setWeatherDustLine(null);
      setWeatherDustGrade(null);
      setWeatherPlace(null);
      setWeatherNews([]);
      setWeatherError(e instanceof Error ? e.message : "날씨 조회 실패");
    } finally {
      if (seq === weatherFetchSeq.current) {
        setWeatherLoading(false);
      }
    }
  }, [regionCode, weatherCoords]);

  /** 접속·채널 변경은 useEffect, 수동 주기는 F5 새로고침(피드+날씨·뉴스) */
  const refreshPage = useCallback(() => {
    void fetchPosts();
    void fetchWeather();
  }, [fetchPosts, fetchWeather]);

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
                ? null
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

  useEffect(() => {
    if (retroModalOpen || randomModalOpen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.repeat) return;

      if (handleDosArrowKey(e)) {
        return;
      }

      switch (e.key) {
        case "F2":
          e.preventDefault();
          focusAndSelect(channelSearchRef.current);
          flashCmd("채널 검색");
          return;
        case "F3":
          e.preventDefault();
          handleLocateMe();
          flashCmd("내 위치 조회");
          return;
        case "F4":
          e.preventDefault();
          void fetchWeather();
          flashCmd("날씨 갱신");
          return;
        case "F5":
          e.preventDefault();
          refreshPage();
          flashCmd("새로고침");
          return;
        case "F6":
          e.preventDefault();
          focusTextareaAtCaret(composerRef.current);
          flashCmd("메시지 입력");
          return;
        case "F7": {
          e.preventDefault();
          if (!session) return;
          if (idEditing) {
            focusAndSelect(idInputRef.current);
          } else {
            startIdEdit();
          }
          flashCmd("ID 편집");
          return;
        }
        case "F8":
          e.preventDefault();
          setTheme((t) => (t === "classic" ? "terminal" : "classic"));
          flashCmd("테마 전환");
          return;
        case "F9":
          e.preventDefault();
          openRandomNicknameModal();
          flashCmd("랜덤 닉네임");
          return;
        default:
          return;
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    retroModalOpen,
    randomModalOpen,
    refreshPage,
    fetchWeather,
    handleLocateMe,
    flashCmd,
    session,
    idEditing,
  ]);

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
        <div className={styles.sysBar}>
          <span>MODEM-TONGSIN.EXE</span>
          <span>
            CH = <strong>{channelLabel}</strong>
          </span>
        </div>

        <div className={styles.contentPad}>
          <div className={styles.titleBox}>
            <div className={styles.titleCyan}>
              MODEM-TONGSIN &nbsp;v1.0 &nbsp;[BBS/CHAT]
            </div>
            <div>동네 날씨 공유 채널 — 90s BBS</div>
          </div>

          <div className={styles.mainColumns}>
            <aside
              className={`${styles.sidebar}${channelSidebarOpen ? "" : ` ${styles.sidebarMobileClosed}`}`}
              data-dos-col="channel"
              aria-label="채널 선택"
            >
              <button
                type="button"
                className={styles.sidebarTitle}
                data-dos-nav-item
                aria-expanded={channelSidebarOpen}
                aria-controls="channel-sidebar-body"
                onClick={() => {
                  if (!window.matchMedia("(max-width: 640px)").matches) return;
                  setChannelSidebarOpen((open) => !open);
                }}
              >
                <span className={styles.sidebarTitleDesktop}>◈ 채 널 ◈</span>
                <span className={styles.sidebarTitleMobile}>
                  {channelSidebarOpen
                    ? "▲ ◈ 채 널 ◈"
                    : `▼ ◈ 채 널 ◈ · ${channelLabel}`}
                </span>
              </button>
              <div
                id="channel-sidebar-body"
                className={styles.sidebarBody}
              >
                <ChannelPicker
                  value={regionCode}
                  onChange={onChannelChange}
                  searchInputRef={channelSearchRef}
                />
                {useMock ? (
                  <div className={styles.mockBadge}>MOCK DB</div>
                ) : null}
              </div>
            </aside>

            <div className={styles.mainPane} data-dos-col="main">
              <div
                className={styles.statusLine}
                data-dos-row
                data-dos-cross="toolbar"
                data-dos-down="composer"
              >
                <button
                  type="button"
                  className={styles.inlineBtn}
                  data-dos-nav-item
                  onClick={handleLocateMe}
                  disabled={geoLoading}
                >
                  {geoLoading ? "[위치 확인중…]" : "[내 위치(F3)]"}
                </button>
                <button
                  type="button"
                  className={styles.inlineBtn}
                  data-dos-nav-item
                  onClick={() => refreshPage()}
                  disabled={loading}
                >
                  [새로고침(F5)]
                </button>
                <button
                  type="button"
                  className={styles.inlineBtn}
                  data-dos-nav-item
                  onClick={() => void fetchWeather()}
                  disabled={weatherLoading}
                >
                  {weatherLoading ? "[날씨 갱신중…]" : "[날씨(F4)]"}
                </button>
                <button
                  type="button"
                  className={styles.inlineBtn}
                  data-dos-nav-item
                  onClick={() =>
                    setTheme((t) => (t === "classic" ? "terminal" : "classic"))
                  }
                >
                  [테마(F8):{theme === "classic" ? "클래식" : "터미널"}]
                </button>
              </div>

              <WeatherPanel
                placeLabel={weatherPlace ?? channelLabel}
                loading={weatherLoading}
                error={weatherError}
                line={weatherLine}
                code={weatherCode}
                dustLine={weatherDustLine}
                dustGrade={weatherDustGrade}
                news={weatherNews}
                showIconGallery={showWeatherIconGallery}
              />
              {geoHint ? (
                <p className={styles.footerNote}>{geoHint}</p>
              ) : null}

              <section
                className={styles.idPanel}
                aria-label="익명 ID"
              >
                <div
                  className={styles.idRow}
                  data-dos-row
                  data-dos-down="composer"
                >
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
                      aria-keyshortcuts="F7"
                    />
                  ) : (
                    <span className={styles.idDisplay}>
                      {session?.nickname ?? "…"}
                    </span>
                  )}
                  <button
                    type="button"
                    className={styles.inlineBtn}
                    data-dos-nav-item
                    onClick={toggleIdEditOrApply}
                    disabled={!session}
                  >
                    {idEditing ? "[적용]" : "[편집(F7)]"}
                  </button>
                  <button
                    type="button"
                    className={styles.inlineBtn}
                    data-dos-nav-item
                    onClick={openRandomNicknameModal}
                    disabled={!session || idEditing}
                    title={idEditing ? "편집을 마친 뒤 사용하세요" : undefined}
                  >
                    [랜덤(F9)]
                  </button>
                </div>
                {nicknameError ? (
                  <p className={styles.error}>! {nicknameError}</p>
                ) : null}
              </section>

              <div className={styles.feedHeader}>
                ── {channelLabel} 피드 ({posts.length}건 표시) ──
              </div>
              <div className={styles.feedScroll}>
                {nextCursor ? (
                  <div style={{ marginBottom: 8 }} data-dos-row>
                    <button
                      type="button"
                      className={styles.inlineBtn}
                      data-dos-nav-item
                      disabled={loading}
                      onClick={() => void fetchPosts(nextCursor, true)}
                    >
                      [더 보기]
                    </button>
                  </div>
                ) : null}
                {posts.length === 0 && !loading ? (
                  <p className={styles.empty}>
                    (빈 채널: 아직 글이 없습니다. 첫 메시지를 남겨 보세요.)
                  </p>
                ) : (
                  <ul className={styles.postList}>
                    {posts.map((post) => (
                      <PostRow
                        key={post.id}
                        post={post}
                        reported={reported.has(post.id)}
                        reporting={reportingId === post.id}
                        onReport={handleReport}
                      />
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <div
            className={styles.composerPanel}
            data-dos-col="main"
            data-dos-composer
          >
            <Composer
              onSubmit={handleSubmit}
              disabled={!session}
              textareaRef={composerRef}
            />
          </div>

          <p className={styles.footerNote}>
            ※ F2 채널 · F3 위치 · F4 날씨 · F5 새로고침(피드·뉴스) · F6 입력 · F7 ID
            · F8 테마 · F9 랜덤 · Tab 필드 · ↑↓←→ 메뉴 이동 · Enter 실행 · GPS는
            기기 안에서만 변환
          </p>
        </div>

        <div className={styles.sysBar}>
          {/* <span>
            명령 &gt;{" "}
            {cmdEcho ? (
              <span className={styles.cmdEcho}>{cmdEcho} </span>
            ) : null}
            <span className={styles.cursor}>█</span>
          </span> */}
          <span className={styles.sysBarHotkeys} aria-hidden>
            F2~F9 단축키
          </span>
          <span>14400bps</span>
        </div>
      </div>
    </>
  );
}