/**
 * 채널 코드 정책
 * - `KR-ALL-PLAZA`: 전국 광장
 * - `XXXXXXXXXX` (10자리): 행정안전부 법정동코드 (시·군·구 또는 읍·면·동)
 * - `KR-…` (레거시): GPS 거점용 — 신규 선택에는 미사용
 */
export {
  CHANNELS,
  CHANNEL_GROUP_ORDER,
  DEFAULT_REGION_CODE,
  channelsGroupedForSelect,
  getChannelByCode,
  resolveRegionFromCoords,
} from "./regions-gps";

export {
  PLAZA_REGION_CODE,
  isBjdongCode,
  isPlazaCode,
  getBjdongLevel,
} from "./bjdong-code";

export {
  getRegionLabel,
  getRegionShortName,
  searchBjdong,
  loadSidoFile,
  loadBjdongIndex,
  mapLegacyGpsToBjdong,
  PLAZA_REGION_CODE as DEFAULT_PLAZA,
} from "./bjdong-client";