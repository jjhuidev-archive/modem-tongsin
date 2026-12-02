const WEATHER_NEWS_RE =
  /날씨|기상|폭설|한파|태풍|강수|폭우|폭염|체감|영하|영상|적설|미세먼지|황사|특보|쌀쌀|추위|더위|기온|강풍|결빙|우박|호우|가뭄|장마|안개|소나기/i;

export function isWeatherNewsTitle(title: string): boolean {
  return WEATHER_NEWS_RE.test(title);
}

/** Google 뉴스 제목 끝 " - 언론사" 제거 */
export function trimNewsTitle(title: string): string {
  const idx = title.lastIndexOf(" - ");
  if (idx > 20) return title.slice(0, idx).trim();
  return title.trim();
}