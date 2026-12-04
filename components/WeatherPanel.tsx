import type { DustGrade } from "@/lib/air-quality";
import { weatherCodeLabel } from "@/lib/weather-codes";
import { trimNewsTitle } from "@/lib/weather-news-filter";
import type { WeatherDayForecast, WeatherHeadline } from "@/lib/weather-types";
import styles from "@/styles/retro.module.css";
import { WeatherDotIcon } from "./WeatherDotIcon";
import { WeatherIconGallery } from "./WeatherIconGallery";

type PanelView = "today" | "weekly";

type Props = {
  placeLabel: string;
  loading: boolean;
  error: string | null;
  line: string | null;
  code: number | null;
  dustLine: string | null;
  dustGrade: DustGrade | null;
  news: WeatherHeadline[];
  weekly: WeatherDayForecast[];
  panelView: PanelView;
  showIconGallery: boolean;
};

export function WeatherPanel({
  placeLabel,
  loading,
  error,
  line,
  code,
  dustLine,
  dustGrade,
  news,
  weekly,
  panelView,
  showIconGallery,
}: Props) {
  const showPanel =
    loading ||
    error ||
    line ||
    showIconGallery ||
    news.length > 0 ||
    weekly.length > 0 ||
    panelView === "weekly";

  if (!showPanel) return null;

  const showToday = panelView === "today";
  const showWeekly = panelView === "weekly";

  return (
    <section className={styles.weatherPanel} aria-label="WX 스테이션 · 날씨·대기">
      {loading && !line && showToday ? (
        <p className={styles.weatherRow}>
          <span className={styles.weatherRowKey}>…</span>
          <span className={styles.weatherRowVal}>불러오는 중</span>
        </p>
      ) : null}

      {error ? (
        <p className={styles.weatherRow} data-state="error">
          <span className={styles.weatherRowKey}>!</span>
          <span className={styles.weatherRowVal}>{error}</span>
        </p>
      ) : null}

      {showToday && line ? (
        <>
          <p className={styles.weatherRow}>
            <span className={styles.weatherRowKey}>
              {code != null ? (
                <WeatherDotIcon
                  weatherCode={code}
                  variant="inline"
                  label={line}
                />
              ) : (
                "WX"
              )}
            </span>
            <span className={styles.weatherRowVal}>
              <strong>{placeLabel}</strong>
              <span aria-hidden> · </span>
              {line}
            </span>
          </p>
          {dustLine ? (
            <p
              className={styles.weatherRow}
              data-row="dx"
              data-grade={dustGrade ?? undefined}
            >
              <span className={styles.weatherRowVal}>{dustLine}</span>
            </p>
          ) : null}
        </>
      ) : null}

      {showWeekly ? (
        <div className={styles.weatherPanelSection}>
          <p className={styles.weatherPanelSubhead}>
            ── 주간 · <strong>{placeLabel}</strong> ──
          </p>
          {loading && weekly.length === 0 ? (
            <p className={styles.weatherRow}>
              <span className={styles.weatherRowKey}>…</span>
              <span className={styles.weatherRowVal}>불러오는 중</span>
            </p>
          ) : null}
          <ul className={styles.weatherWeekList}>
            {weekly.map((day) => {
              const summary = `${day.weekdayLabel} · ${weatherCodeLabel(day.weatherCode)} · ${day.tempMin}° / ${day.tempMax}°`;
              return (
                <li key={day.date} className={styles.weatherRow}>
                  <span className={styles.weatherRowKey}>
                    <WeatherDotIcon
                      weatherCode={day.weatherCode}
                      variant="inline"
                      label={summary}
                    />
                  </span>
                  <span className={styles.weatherRowVal}>{summary}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {showIconGallery ? (
        <WeatherIconGallery embedded />
      ) : null}

      {showToday && !loading && line && news.length > 0 ? (
        <ul className={`${styles.weatherNewsList} ${styles.weatherNewsListCompact}`}>
          {news.map((item, i) => (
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
      ) : null}
    </section>
  );
}