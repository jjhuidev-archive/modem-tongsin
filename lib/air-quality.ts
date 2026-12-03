/** 환경부 대기환경기준 (μg/m³) — PM10·PM2.5 */
export type DustGrade = "좋음" | "보통" | "나쁨" | "매우나쁨";

export function pm25Grade(ug: number): DustGrade {
  if (ug <= 15) return "좋음";
  if (ug <= 35) return "보통";
  if (ug <= 75) return "나쁨";
  return "매우나쁨";
}

export function pm10Grade(ug: number): DustGrade {
  if (ug <= 30) return "좋음";
  if (ug <= 80) return "보통";
  if (ug <= 150) return "나쁨";
  return "매우나쁨";
}

const GRADE_RANK: Record<DustGrade, number> = {
  좋음: 0,
  보통: 1,
  나쁨: 2,
  "매우나쁨": 3,
};

export function overallDustGrade(pm10: number, pm25: number): DustGrade {
  const g10 = pm10Grade(pm10);
  const g25 = pm25Grade(pm25);
  return GRADE_RANK[g10] >= GRADE_RANK[g25] ? g10 : g25;
}

export function formatDustSnippet(pm10: number, pm25: number): string {
  const a = Math.round(pm10);
  const b = Math.round(pm25);
  const grade = overallDustGrade(pm10, pm25);
  return `미세 ${a}μg · 초미세 ${b}μg (${grade})`;
}