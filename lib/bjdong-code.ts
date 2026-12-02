/** 전체 광장 (법정동코드 체계와 별도) */
export const PLAZA_REGION_CODE = "KR-ALL-PLAZA";

/** 행정안전부 10자리 법정동코드 */
export function isBjdongCode(code: string): boolean {
  return /^\d{10}$/.test(code);
}

export function isPlazaCode(code: string): boolean {
  return code === PLAZA_REGION_CODE;
}

export type BjdongLevel = "sido" | "sigungu" | "eupmyeondong" | "ri" | "unknown";

export function getBjdongLevel(code: string): BjdongLevel {
  if (!isBjdongCode(code)) return "unknown";
  const umd = code.slice(5, 8);
  const sgg = code.slice(2, 5);
  const ri = code.slice(8, 10);
  if (ri !== "00") return "ri";
  if (umd !== "000" && sgg !== "000") return "eupmyeondong";
  if (umd === "000" && sgg !== "000") return "sigungu";
  if (code.slice(2) === "00000000") return "sido";
  return "unknown";
}

export function sidoCodeFromBjdong(code: string): string {
  return code.slice(0, 2);
}