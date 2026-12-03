import { allWeatherIconDisplays } from "@/lib/weather-icons";
import { WeatherDotIcon } from "./WeatherDotIcon";
import styles from "@/styles/retro.module.css";

export function WeatherIconGallery({ embedded = false }: { embedded?: boolean }) {
  const items = allWeatherIconDisplays();
  return (
    <div
      className={embedded ? styles.weatherPanelSection : styles.weatherIconGallery}
    >
      <div className={styles.weatherPanelSubhead}>── 기상 아이콘 ──</div>
      <ul className={styles.weatherIconGalleryList}>
        {items.map((item) => (
          <li
            key={item.kind}
            className={styles.weatherIconGalleryItem}
            title={`WMO ${item.sampleCode} · ${item.glyphs.join(" ")}`}
          >
            <WeatherDotIcon
              weatherCode={item.sampleCode}
              variant="badge"
              label={item.tag}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}