import { weatherIconDisplay } from "@/lib/weather-icons";
import styles from "@/styles/retro.module.css";

type Props = {
  weatherCode: number;
  /** 패널 안: 테두리·태그 없이 기호만 */
  variant?: "badge" | "inline";
  /** 스크린리더용 — 기상 요약 문구 */
  label?: string;
};

export function WeatherDotIcon({
  weatherCode,
  variant = "badge",
  label,
}: Props) {
  const { kind, glyphs, tag } = weatherIconDisplay(weatherCode);
  const aria = label ?? `${tag} (${weatherCode})`;
  const inline = variant === "inline";

  return (
    <div
      className={inline ? styles.weatherIconInline : styles.weatherIconBadge}
      data-kind={kind}
      role="img"
      aria-label={aria}
      title={aria}
    >
      <pre className={styles.weatherIconGlyphs} aria-hidden>
        {glyphs.join("\n")}
      </pre>
      {inline ? null : (
        <span className={styles.weatherIconTag} aria-hidden>
          {tag}
        </span>
      )}
    </div>
  );
}