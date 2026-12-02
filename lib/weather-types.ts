export type WeatherHeadline = {
  title: string;
  url: string;
  publishedAt: string | null;
};

export const WEATHER_NEWS_LIMIT = 3;

export type WeatherApiResponse = {
  place: string;
  line: string;
  news: WeatherHeadline[];
  error?: string;
};