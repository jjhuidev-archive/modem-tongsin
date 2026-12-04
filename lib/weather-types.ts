export type WeatherHeadline = {
  title: string;
  url: string;
  publishedAt: string | null;
};

export type WeatherDayForecast = {
  date: string;
  weekdayLabel: string;
  weatherCode: number;
  tempMin: number;
  tempMax: number;
};

export const WEATHER_NEWS_LIMIT = 3;

/** Google 뉴스 RSS에 넣는 기간 제한·국내 키워드 (지역 검색은 오래된 기사가 많음) */
export const WEATHER_NEWS_QUERIES = [
  "날씨 when:1d",
  "기상 when:2d",
  "전국 날씨 when:3d",
] as const;

/** pubDate 기준으로 이보다 오래된 기사는 제외 */
export const WEATHER_NEWS_MAX_AGE_HOURS = 72;

export type WeatherApiResponse = {
  place: string;
  line: string;
  news: WeatherHeadline[];
  error?: string;
};