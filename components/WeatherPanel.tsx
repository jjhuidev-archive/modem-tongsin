import type { DustGrade } from "@/lib/air-quality";
import { trimNewsTitle } from "@/lib/weather-news-filter";
import type { WeatherHeadline } from "@/lib/weather-types";
import styles from "@/styles/retro.module.css";
import { WeatherDotIcon } from "./WeatherDotIcon";
import { WeatherIconGallery } from "./WeatherIconGallery";

type Props = {
  placeLabel: string;
  loading: boolean;
  error: string | null;
  line: string | null;
  code: number | null;
  dustLine: string | null;
  dustGrade: DustGrade | null;
  news: WeatherHeadline[];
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
  showIconGallery,
}: Props) {
  const showPanel =
    loading || error || line || showIconGallery || news.length > 0;
  if (!showPanel) return null;

  return (
    <section className={styles.weatherPanel} aria-label="WX 스테이션 · 날씨·대기">
      {loading && !line ? (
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

      {line ? (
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

      {showIconGallery ? (
        <WeatherIconGallery embedded />
      ) : null}

      {!loading && line && news.length > 0 ? (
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