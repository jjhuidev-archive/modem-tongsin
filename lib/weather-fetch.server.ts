import {
  formatDustSnippet,
  overallDustGrade,
  type DustGrade,
} from "./air-quality";
import { formatWeatherLine } from "./weather-codes";
import { isWeatherNewsTitle } from "./weather-news-filter";
import {
  WEATHER_NEWS_LIMIT,
  WEATHER_NEWS_MAX_AGE_HOURS,
  WEATHER_NEWS_QUERIES,
  type WeatherDayForecast,
  type WeatherHeadline,
} from "./weather-types";

export type { WeatherHeadline };

export type WeatherBundle = {
  place: string;
  line: string;
  /** 미세·초미세 요약 (μg/m³, 환경부 등급) — 없으면 null */
  dustLine: string | null;
  dustGrade: DustGrade | null;
  news: WeatherHeadline[];
  weatherCode: number;
  weekly: WeatherDayForecast[];
};

const OPEN_METEO =
  "https://api.open-meteo.com/v1/forecast?timezone=Asia%2FSeoul";
const OPEN_METEO_AQ =
  "https://air-quality-api.open-meteo.com/v1/air-quality?timezone=Asia%2FSeoul";

type FetchCacheMode = { fresh?: boolean };

function weatherFetchInit(fresh?: boolean): RequestInit {
  return fresh
    ? { cache: "no-store" }
    : { next: { revalidate: 600 } };
}

export async function fetchCurrentWeather(
  lat: number,
  lng: number,
  options?: FetchCacheMode
): Promise<{
  weatherCode: number;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windKmh: number;
}> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
  });
  const res = await fetch(
    `${OPEN_METEO}&${params.toString()}`,
    weatherFetchInit(options?.fresh)
  );
  if (!res.ok) throw new Error("Open-Meteo 조회 실패");
  const data = (await res.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      apparent_temperature?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
  };
  const c = data.current;
  if (!c || c.temperature_2m == null || c.weather_code == null) {
    throw new Error("날씨 데이터 없음");
  }
  return {
    weatherCode: c.weather_code,
    temperature: c.temperature_2m,
    apparentTemperature: c.apparent_temperature ?? c.temperature_2m,
    humidity: c.relative_humidity_2m ?? 0,
    windKmh: (c.wind_speed_10m ?? 0) * 3.6,
  };
}

const KO_WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"] as const;

function seoulDateIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function formatWeekdayLabel(isoDate: string, todayIso: string): string {
  const d = new Date(`${isoDate}T12:00:00+09:00`);
  const w = KO_WEEKDAY[d.getDay()] ?? "?";
  if (isoDate === todayIso) return `오늘(${w})`;
  return w;
}

export async function fetchWeeklyForecast(
  lat: number,
  lng: number,
  options?: FetchCacheMode
): Promise<WeatherDayForecast[]> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "7",
  });
  const res = await fetch(
    `${OPEN_METEO}&${params.toString()}`,
    weatherFetchInit(options?.fresh)
  );
  if (!res.ok) throw new Error("주간 예보 조회 실패");
  const data = (await res.json()) as {
    daily?: {
      time?: string[];
      weather_code?: number[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
    };
  };
  const daily = data.daily;
  if (!daily?.time?.length) {
    throw new Error("주간 예보 데이터 없음");
  }
  const todayIso = seoulDateIso();
  const out: WeatherDayForecast[] = [];
  for (let i = 0; i < daily.time.length; i++) {
    const date = daily.time[i];
    const weatherCode = daily.weather_code?.[i];
    const tempMax = daily.temperature_2m_max?.[i];
    const tempMin = daily.temperature_2m_min?.[i];
    if (
      !date ||
      weatherCode == null ||
      tempMax == null ||
      tempMin == null
    ) {
      continue;
    }
    out.push({
      date,
      weekdayLabel: formatWeekdayLabel(date, todayIso),
      weatherCode,
      tempMin: Math.round(tempMin),
      tempMax: Math.round(tempMax),
    });
  }
  if (!out.length) throw new Error("주간 예보 데이터 없음");
  return out;
}

export async function fetchCurrentAirQuality(
  lat: number,
  lng: number,
  options?: FetchCacheMode
): Promise<{ pm10: number; pm25: number } | null> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: "pm10,pm2_5",
  });
  try {
    const res = await fetch(
      `${OPEN_METEO_AQ}&${params.toString()}`,
      weatherFetchInit(options?.fresh)
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      current?: { pm10?: number; pm2_5?: number };
    };
    const c = data.current;
    if (c?.pm10 == null || c.pm2_5 == null) return null;
    return { pm10: c.pm10, pm25: c.pm2_5 };
  } catch {
    return null;
  }
}

function decodeXmlText(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export async function fetchWeatherNews(
  query: string,
  limit = 24
): Promise<WeatherHeadline[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`;
  const res = await fetch(url, {
    headers: { "User-Agent": "modem-tongsin/1.0" },
    cache: "no-store",
  });
  if (!res.ok) return [];
  const xml = await res.text();
  const items: WeatherHeadline[] = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let block: RegExpExecArray | null;
  while ((block = itemRe.exec(xml)) && items.length < limit) {
    const chunk = block[1];
    const titleM =
      chunk.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i) ??
      chunk.match(/<title>([\s\S]*?)<\/title>/i);
    const linkM =
      chunk.match(/<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>/i) ??
      chunk.match(/<link>([\s\S]*?)<\/link>/i);
    const dateM = chunk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    if (!titleM || !linkM) continue;
    const title = decodeXmlText(titleM[1].trim());
    const urlRaw = decodeXmlText(linkM[1].trim());
    if (!title || !urlRaw) continue;
    items.push({
      title,
      url: urlRaw,
      publishedAt: dateM ? decodeXmlText(dateM[1].trim()) : null,
    });
  }
  return items;
}

function headlinePublishedMs(item: WeatherHeadline): number | null {
  if (!item.publishedAt) return null;
  const ms = Date.parse(item.publishedAt);
  return Number.isFinite(ms) ? ms : null;
}

function isRecentHeadline(item: WeatherHeadline, nowMs: number): boolean {
  const ms = headlinePublishedMs(item);
  if (ms == null) return true;
  const maxAgeMs = WEATHER_NEWS_MAX_AGE_HOURS * 60 * 60 * 1000;
  return nowMs - ms <= maxAgeMs;
}

function sortHeadlinesByRecency(items: WeatherHeadline[]): WeatherHeadline[] {
  return [...items].sort((a, b) => {
    const am = headlinePublishedMs(a);
    const bm = headlinePublishedMs(b);
    if (am == null && bm == null) return 0;
    if (am == null) return 1;
    if (bm == null) return -1;
    return bm - am;
  });
}

function takeUniqueHeadlines(
  source: WeatherHeadline[],
  limit: number
): WeatherHeadline[] {
  const seen = new Set<string>();
  const out: WeatherHeadline[] = [];
  for (const item of source) {
    const key = item.title.slice(0, 80);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

/** 최근 N건 풀에서 매 요청마다 다른 3건 노출 (F5 시 체감 갱신) */
const WEATHER_NEWS_POOL = 15;

function pickRotatingHeadlines(
  pool: WeatherHeadline[],
  limit: number
): WeatherHeadline[] {
  if (pool.length <= limit) return pool;
  const maxStart = pool.length - limit;
  const start = Math.floor(Math.random() * (maxStart + 1));
  return pool.slice(start, start + limit);
}

function pickWeatherHeadlines(raw: WeatherHeadline[]): WeatherHeadline[] {
  const nowMs = Date.now();
  const recent = sortHeadlinesByRecency(
    raw.filter((item) => isRecentHeadline(item, nowMs))
  );
  const weatherOnly = recent.filter((item) => isWeatherNewsTitle(item.title));
  const pool = takeUniqueHeadlines(weatherOnly, WEATHER_NEWS_POOL);
  if (pool.length > 0) {
    return pickRotatingHeadlines(pool, WEATHER_NEWS_LIMIT);
  }
  const fallback = takeUniqueHeadlines(recent, WEATHER_NEWS_POOL);
  return pickRotatingHeadlines(fallback, WEATHER_NEWS_LIMIT);
}

/** 네이버 날씨처럼 전국·최근 기상 뉴스 위주 (Google News RSS) */
export async function fetchLatestWeatherNews(
  limit = 32
): Promise<WeatherHeadline[]> {
  const merged: WeatherHeadline[] = [];
  const seen = new Set<string>();
  for (const query of WEATHER_NEWS_QUERIES) {
    const batch = await fetchWeatherNews(query, 20);
    for (const item of batch) {
      const key = item.title.slice(0, 80);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
      if (merged.length >= limit) return merged;
    }
  }
  return merged;
}

export async function buildWeatherBundle(input: {
  lat: number;
  lng: number;
  placeLabel: string;
  /** `/api/weather` 등 사용자 갱신 — 캐시 없이 RSS·Open-Meteo 재조회 */
  fresh?: boolean;
}): Promise<WeatherBundle> {
  const [current, air, weekly] = await Promise.all([
    fetchCurrentWeather(input.lat, input.lng, { fresh: input.fresh }),
    fetchCurrentAirQuality(input.lat, input.lng, { fresh: input.fresh }),
    fetchWeeklyForecast(input.lat, input.lng, { fresh: input.fresh }).catch(
      (e) => {
        console.error("weekly forecast fetch failed", e);
        return [] as WeatherDayForecast[];
      }
    ),
  ]);
  const dustLine = air ? formatDustSnippet(air.pm10, air.pm25) : null;
  const dustGrade = air ? overallDustGrade(air.pm10, air.pm25) : null;
  let news: WeatherHeadline[] = [];
  try {
    const rawNews = await fetchLatestWeatherNews();
    news = pickWeatherHeadlines(rawNews);
  } catch (e) {
    console.error("weather news fetch failed", e);
  }
  return {
    place: input.placeLabel,
    line: formatWeatherLine(current),
    dustLine,
    dustGrade,
    news,
    weatherCode: current.weatherCode,
    weekly,
  };
}