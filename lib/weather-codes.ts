/** Open-Meteo WMO weather_code → 한글 (요약) */
export function weatherCodeLabel(code: number): string {
  if (code === 0) return "맑음";
  if (code <= 3) return "구름";
  if (code <= 48) return "안개";
  if (code <= 57) return "이슬비";
  if (code <= 67) return "비";
  if (code <= 77) return "눈";
  if (code <= 82) return "소나기";
  if (code <= 86) return "눈";
  if (code <= 99) return "뇌우";
  return "변화";
}

export function formatWeatherLine(input: {
  weatherCode: number;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windKmh: number;
}): string {
  const cond = weatherCodeLabel(input.weatherCode);
  const t = Math.round(input.temperature);
  const feel = Math.round(input.apparentTemperature);
  const hum = Math.round(input.humidity);
  const wind = Math.round(input.windKmh);
  return `${cond} · ${t}°C (체감 ${feel}°C) · 습 ${hum}% · 풍 ${wind}km/h`;
}