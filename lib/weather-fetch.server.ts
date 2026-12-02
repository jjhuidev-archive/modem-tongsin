import { formatWeatherLine } from "./weather-codes";
import { isWeatherNewsTitle } from "./weather-news-filter";
import { WEATHER_NEWS_LIMIT, type WeatherHeadline } from "./weather-types";

export type { WeatherHeadline };

export type WeatherBundle = {
  place: string;
  line: string;
  news: WeatherHeadline[];
};

const OPEN_METEO =
  "https://api.open-meteo.com/v1/forecast?timezone=Asia%2FSeoul";

export async function fetchCurrentWeather(
  lat: number,
  lng: number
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
  const res = await fetch(`${OPEN_METEO}&${params.toString()}`, {
    next: { revalidate: 600 },
  });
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

function pickWeatherHeadlines(raw: WeatherHeadline[]): WeatherHeadline[] {
  const weatherOnly = raw.filter((item) => isWeatherNewsTitle(item.title));
  const picked = takeUniqueHeadlines(weatherOnly, WEATHER_NEWS_LIMIT);
  if (picked.length > 0) return picked;
  return takeUniqueHeadlines(raw, WEATHER_NEWS_LIMIT);
}

export async function buildWeatherBundle(input: {
  lat: number;
  lng: number;
  placeLabel: string;
  newsQuery: string;
}): Promise<WeatherBundle> {
  const current = await fetchCurrentWeather(input.lat, input.lng);
  let news: WeatherHeadline[] = [];
  try {
    const rawNews = await fetchWeatherNews(input.newsQuery);
    news = pickWeatherHeadlines(rawNews);
  } catch (e) {
    console.error("weather news fetch failed", e);
  }
  return {
    place: input.placeLabel,
    line: formatWeatherLine(current),
    news,
  };
}