/** Open-Meteo WMO code → 아이콘 카테고리 */
export type WeatherIconKind =
  | "clear"
  | "cloud"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "shower"
  | "storm"
  | "unknown";

export function weatherIconKind(code: number): WeatherIconKind {
  if (code === 0) return "clear";
  if (code <= 3) return "cloud";
  if (code <= 48) return "fog";
  if (code <= 57) return "drizzle";
  if (code <= 67) return "rain";
  if (code <= 77) return "snow";
  if (code <= 82) return "shower";
  if (code <= 86) return "snow";
  if (code <= 99) return "storm";
  return "unknown";
}

/** 한눈에 구분되는 기호 + 짧은 설명 (도트 매트릭스 대신) */
const ICONS: Record<
  WeatherIconKind,
  { glyphs: readonly string[]; tag: string }
> = {
  clear: { glyphs: ["☀"], tag: "맑음" },
  cloud: { glyphs: ["☁"], tag: "구름" },
  fog: { glyphs: ["≈", "☁"], tag: "안개" },
  drizzle: { glyphs: ["···", "☁"], tag: "이슬비" },
  rain: { glyphs: ["☂"], tag: "비" },
  snow: { glyphs: ["❄"], tag: "눈" },
  shower: { glyphs: ["☂", "↓↓"], tag: "소나기" },
  storm: { glyphs: ["⚡"], tag: "뇌우" },
  unknown: { glyphs: ["?"], tag: "?" },
};

export type WeatherIconDisplay = {
  kind: WeatherIconKind;
  glyphs: readonly string[];
  tag: string;
};

export function weatherIconDisplay(code: number): WeatherIconDisplay {
  const kind = weatherIconKind(code);
  const { glyphs, tag } = ICONS[kind];
  return { kind, glyphs, tag };
}

/** 미리보기·문서용 — WMO 예시 코드 */
export const WEATHER_ICON_SAMPLES: readonly {
  kind: WeatherIconKind;
  sampleCode: number;
  note: string;
}[] = [
  { kind: "clear", sampleCode: 0, note: "맑음" },
  { kind: "cloud", sampleCode: 2, note: "구름조금" },
  { kind: "fog", sampleCode: 45, note: "안개" },
  { kind: "drizzle", sampleCode: 51, note: "이슬비" },
  { kind: "rain", sampleCode: 61, note: "비" },
  { kind: "snow", sampleCode: 71, note: "눈" },
  { kind: "shower", sampleCode: 80, note: "소나기" },
  { kind: "storm", sampleCode: 95, note: "뇌우" },
  { kind: "unknown", sampleCode: 100, note: "기타" },
];

export function allWeatherIconDisplays(): (WeatherIconDisplay & {
  sampleCode: number;
  note: string;
})[] {
  return WEATHER_ICON_SAMPLES.map(({ kind, sampleCode, note }) => ({
    ...weatherIconDisplay(sampleCode),
    sampleCode,
    note,
  }));
}