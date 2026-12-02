import type { ChannelDefinition } from "./types";

/** GPS·수동 선택용 전국 거점 채널 (좌표는 클라이언트에서만 사용) */
export const CHANNELS: ChannelDefinition[] = [
  {
    region_code: "KR-ALL-PLAZA",
    label: "전체 광장",
    shortName: "광장",
    group: "전국",
    lat: 36.5,
    lng: 127.8,
    radiusKm: 99999,
  },

  // 서울
  {
    region_code: "KR-11-110-JONGNO",
    label: "서울 종로구 (광화문·종로)",
    shortName: "종로",
    group: "서울",
    lat: 37.5704,
    lng: 126.9769,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-140-JUNG",
    label: "서울 중구 (명동·을지로)",
    shortName: "중구",
    group: "서울",
    lat: 37.5641,
    lng: 126.9979,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-320-SEONGSU",
    label: "서울 성동구 (성수·왕십리)",
    shortName: "성수",
    group: "서울",
    lat: 37.5445,
    lng: 127.0559,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-410-MAPO",
    label: "서울 마포구 (홍대·합정)",
    shortName: "홍대",
    group: "서울",
    lat: 37.5563,
    lng: 126.9236,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-420-YEONGDEUNGPO",
    label: "서울 영등포구 (여의도)",
    shortName: "여의도",
    group: "서울",
    lat: 37.5219,
    lng: 126.9245,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-590-SADANG",
    label: "서울 동작구 (사당·신림)",
    shortName: "사당",
    group: "서울",
    lat: 37.4765,
    lng: 126.9817,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-680-YEOKSAM",
    label: "서울 강남구 (역삼·선릉)",
    shortName: "역삼",
    group: "서울",
    lat: 37.5009,
    lng: 127.0374,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-690-SONGPA",
    label: "서울 송파구 (잠실·석촌)",
    shortName: "잠실",
    group: "서울",
    lat: 37.5133,
    lng: 127.1002,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-700-GANGDONG",
    label: "서울 강동구 (천호·길동)",
    shortName: "강동",
    group: "서울",
    lat: 37.5301,
    lng: 127.1238,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-470-GANGSEO",
    label: "서울 강서구 (마곡·화곡)",
    shortName: "강서",
    group: "서울",
    lat: 37.5611,
    lng: 126.8325,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-350-NOWON",
    label: "서울 노원구",
    shortName: "노원",
    group: "서울",
    lat: 37.6542,
    lng: 127.0568,
    radiusKm: 4,
  },
  {
    region_code: "KR-11-650-SEOCHO",
    label: "서울 서초구 (양재·교대)",
    shortName: "서초",
    group: "서울",
    lat: 37.4837,
    lng: 127.0324,
    radiusKm: 4,
  },

  // 인천·경기
  {
    region_code: "KR-28-230-BUPYEONG",
    label: "인천 부평구",
    shortName: "부평",
    group: "인천·경기",
    lat: 37.5068,
    lng: 126.7218,
    radiusKm: 6,
  },
  {
    region_code: "KR-28-260-SONGDO",
    label: "인천 연수구 (송도)",
    shortName: "송도",
    group: "인천·경기",
    lat: 37.3821,
    lng: 126.6565,
    radiusKm: 6,
  },
  {
    region_code: "KR-41-110-SUWON",
    label: "경기 수원시",
    shortName: "수원",
    group: "인천·경기",
    lat: 37.2636,
    lng: 127.0286,
    radiusKm: 8,
  },
  {
    region_code: "KR-41-130-SEONGNAM",
    label: "경기 성남시 (분당·판교)",
    shortName: "성남",
    group: "인천·경기",
    lat: 37.3843,
    lng: 127.1226,
    radiusKm: 8,
  },
  {
    region_code: "KR-41-280-GOYANG",
    label: "경기 고양시 (일산)",
    shortName: "일산",
    group: "인천·경기",
    lat: 37.6584,
    lng: 126.7695,
    radiusKm: 8,
  },
  {
    region_code: "KR-41-310-YONGIN",
    label: "경기 용인시 (수지·기흥)",
    shortName: "용인",
    group: "인천·경기",
    lat: 37.3219,
    lng: 127.0952,
    radiusKm: 8,
  },
  {
    region_code: "KR-41-170-ANYANG",
    label: "경기 안양시",
    shortName: "안양",
    group: "인천·경기",
    lat: 37.3943,
    lng: 126.9568,
    radiusKm: 6,
  },
  {
    region_code: "KR-41-150-BUCHEON",
    label: "경기 부천시",
    shortName: "부천",
    group: "인천·경기",
    lat: 37.5045,
    lng: 126.766,
    radiusKm: 6,
  },
  {
    region_code: "KR-37-310-DANWON",
    label: "경기 안산시 단원구",
    shortName: "단원",
    group: "인천·경기",
    lat: 37.3271,
    lng: 126.8155,
    radiusKm: 7,
  },
  {
    region_code: "KR-41-222-GIMPO",
    label: "경기 김포시",
    shortName: "김포",
    group: "인천·경기",
    lat: 37.6153,
    lng: 126.7155,
    radiusKm: 7,
  },
  {
    region_code: "KR-41-250-HWASEONG",
    label: "경기 화성시 (동탄)",
    shortName: "동탄",
    group: "인천·경기",
    lat: 37.2044,
    lng: 127.071,
    radiusKm: 9,
  },
  {
    region_code: "KR-41-190-UIJEONGBU",
    label: "경기 의정부시",
    shortName: "의정부",
    group: "인천·경기",
    lat: 37.7381,
    lng: 127.0344,
    radiusKm: 7,
  },
  {
    region_code: "KR-41-360-NAMYANGJU",
    label: "경기 남양주시",
    shortName: "남양주",
    group: "인천·경기",
    lat: 37.6363,
    lng: 127.2165,
    radiusKm: 8,
  },
  {
    region_code: "KR-41-330-PAJU",
    label: "경기 파주시",
    shortName: "파주",
    group: "인천·경기",
    lat: 37.7595,
    lng: 126.7779,
    radiusKm: 8,
  },
  {
    region_code: "KR-41-290-PYEONGTAEK",
    label: "경기 평택시",
    shortName: "평택",
    group: "인천·경기",
    lat: 36.9921,
    lng: 127.087,
    radiusKm: 8,
  },

  // 강원
  {
    region_code: "KR-42-110-CHUNCHEON",
    label: "강원 춘천시",
    shortName: "춘천",
    group: "강원",
    lat: 37.8813,
    lng: 127.7298,
    radiusKm: 12,
  },
  {
    region_code: "KR-42-150-WONJU",
    label: "강원 원주시",
    shortName: "원주",
    group: "강원",
    lat: 37.3422,
    lng: 127.9202,
    radiusKm: 12,
  },
  {
    region_code: "KR-42-130-GANGNEUNG",
    label: "강원 강릉시",
    shortName: "강릉",
    group: "강원",
    lat: 37.7519,
    lng: 128.876,
    radiusKm: 12,
  },
  {
    region_code: "KR-42-170-SOKCHO",
    label: "강원 속초시",
    shortName: "속초",
    group: "강원",
    lat: 38.207,
    lng: 128.5918,
    radiusKm: 10,
  },

  // 충청
  {
    region_code: "KR-36-000-SEJONG",
    label: "세종특별자치시",
    shortName: "세종",
    group: "충청",
    lat: 36.4801,
    lng: 127.2892,
    radiusKm: 14,
  },
  {
    region_code: "KR-30-110-DAEJEON",
    label: "대전 유성구·둔산",
    shortName: "대전",
    group: "충청",
    lat: 36.3504,
    lng: 127.3845,
    radiusKm: 12,
  },
  {
    region_code: "KR-43-110-CHEONGJU",
    label: "충북 청주시",
    shortName: "청주",
    group: "충청",
    lat: 36.6424,
    lng: 127.489,
    radiusKm: 12,
  },
  {
    region_code: "KR-44-130-CHEONAN",
    label: "충남 천안시",
    shortName: "천안",
    group: "충청",
    lat: 36.8151,
    lng: 127.1139,
    radiusKm: 12,
  },
  {
    region_code: "KR-44-177-ASAN",
    label: "충남 아산시",
    shortName: "아산",
    group: "충청",
    lat: 36.7898,
    lng: 127.0019,
    radiusKm: 10,
  },
  {
    region_code: "KR-44-270-SEOSAN",
    label: "충남 서산시",
    shortName: "서산",
    group: "충청",
    lat: 36.7848,
    lng: 126.4503,
    radiusKm: 12,
  },

  // 전라
  {
    region_code: "KR-29-110-GWANGJU",
    label: "광주 동구·금남로",
    shortName: "광주",
    group: "전라",
    lat: 35.1521,
    lng: 126.8885,
    radiusKm: 12,
  },
  {
    region_code: "KR-45-110-JEONJU",
    label: "전북 전주시",
    shortName: "전주",
    group: "전라",
    lat: 35.8242,
    lng: 127.148,
    radiusKm: 12,
  },
  {
    region_code: "KR-46-110-MOKPO",
    label: "전남 목포시",
    shortName: "목포",
    group: "전라",
    lat: 34.8118,
    lng: 126.3922,
    radiusKm: 12,
  },
  {
    region_code: "KR-46-130-YEOSU",
    label: "전남 여수시",
    shortName: "여수",
    group: "전라",
    lat: 34.7604,
    lng: 127.6622,
    radiusKm: 12,
  },
  {
    region_code: "KR-46-150-SUNCHEON",
    label: "전남 순천시",
    shortName: "순천",
    group: "전라",
    lat: 34.9506,
    lng: 127.4872,
    radiusKm: 12,
  },
  {
    region_code: "KR-45-140-IKSAN",
    label: "전북 익산시",
    shortName: "익산",
    group: "전라",
    lat: 35.9483,
    lng: 126.9576,
    radiusKm: 10,
  },

  // 경상
  {
    region_code: "KR-26-210-SEOMYEON",
    label: "부산 부산진구 (서면)",
    shortName: "서면",
    group: "경상",
    lat: 35.1579,
    lng: 129.0593,
    radiusKm: 6,
  },
  {
    region_code: "KR-26-260-HAEUNDAE",
    label: "부산 해운대구",
    shortName: "해운대",
    group: "경상",
    lat: 35.1631,
    lng: 129.1635,
    radiusKm: 6,
  },
  {
    region_code: "KR-26-110-NAMPO",
    label: "부산 중구·영도 (남포·자갈치)",
    shortName: "남포",
    group: "경상",
    lat: 35.0979,
    lng: 129.0322,
    radiusKm: 5,
  },
  {
    region_code: "KR-27-110-DAEGU",
    label: "대구 중구 (동성로)",
    shortName: "대구",
    group: "경상",
    lat: 35.8714,
    lng: 128.596,
    radiusKm: 10,
  },
  {
    region_code: "KR-31-110-ULSAN",
    label: "울산 남구 (삼산)",
    shortName: "울산",
    group: "경상",
    lat: 35.5384,
    lng: 129.3113,
    radiusKm: 12,
  },
  {
    region_code: "KR-47-220-POHANG",
    label: "경북 포항시",
    shortName: "포항",
    group: "경상",
    lat: 36.019,
    lng: 129.3655,
    radiusKm: 12,
  },
  {
    region_code: "KR-47-190-GUMI",
    label: "경북 구미시",
    shortName: "구미",
    group: "경상",
    lat: 36.1195,
    lng: 128.3446,
    radiusKm: 12,
  },
  {
    region_code: "KR-47-130-GYEONGJU",
    label: "경북 경주시",
    shortName: "경주",
    group: "경상",
    lat: 35.8562,
    lng: 129.2248,
    radiusKm: 12,
  },
  {
    region_code: "KR-48-120-CHANGWON",
    label: "경남 창원시",
    shortName: "창원",
    group: "경상",
    lat: 35.2285,
    lng: 128.6811,
    radiusKm: 12,
  },
  {
    region_code: "KR-48-250-GIMHAE",
    label: "경남 김해시",
    shortName: "김해",
    group: "경상",
    lat: 35.2285,
    lng: 128.889,
    radiusKm: 10,
  },
  {
    region_code: "KR-48-170-JINJU",
    label: "경남 진주시",
    shortName: "진주",
    group: "경상",
    lat: 35.1802,
    lng: 128.1076,
    radiusKm: 12,
  },

  // 제주
  {
    region_code: "KR-50-110-JEJU",
    label: "제주 제주시",
    shortName: "제주",
    group: "제주",
    lat: 33.4996,
    lng: 126.5312,
    radiusKm: 14,
  },
  {
    region_code: "KR-50-130-SEOGWIPO",
    label: "제주 서귀포시",
    shortName: "서귀포",
    group: "제주",
    lat: 33.2541,
    lng: 126.5601,
    radiusKm: 14,
  },
];

export const CHANNEL_GROUP_ORDER = [
  "전국",
  "서울",
  "인천·경기",
  "강원",
  "충청",
  "전라",
  "경상",
  "제주",
] as const;

export const DEFAULT_REGION_CODE = "KR-ALL-PLAZA";

const FALLBACK_MAX_KM = 22;

export function getChannelByCode(code: string): ChannelDefinition | undefined {
  return CHANNELS.find((c) => c.region_code === code);
}

export function channelsGroupedForSelect(): {
  group: string;
  channels: ChannelDefinition[];
}[] {
  return CHANNEL_GROUP_ORDER.map((group) => ({
    group,
    channels: CHANNELS.filter((c) => c.group === group),
  })).filter((g) => g.channels.length > 0);
}

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** 클라이언트 전용: GPS 좌표 → 행정 채널 코드 (좌표는 서버로 전송하지 않음) */
export function resolveRegionFromCoords(lat: number, lng: number): string {
  const local = CHANNELS.filter((c) => c.region_code !== "KR-ALL-PLAZA");

  let bestInRadius: ChannelDefinition | null = null;
  let bestInRadiusDist = Infinity;

  for (const ch of local) {
    const d = haversineKm(lat, lng, ch.lat, ch.lng);
    if (d <= ch.radiusKm && d < bestInRadiusDist) {
      bestInRadiusDist = d;
      bestInRadius = ch;
    }
  }
  if (bestInRadius) return bestInRadius.region_code;

  let nearest: ChannelDefinition | null = null;
  let nearestDist = Infinity;
  for (const ch of local) {
    const d = haversineKm(lat, lng, ch.lat, ch.lng);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = ch;
    }
  }
  if (nearest && nearestDist <= FALLBACK_MAX_KM) {
    return nearest.region_code;
  }

  return DEFAULT_REGION_CODE;
}