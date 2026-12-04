/**
 * 게시글에 실명·연락·주소·좌표 등 개인정보가 섞이지 않도록 검사합니다.
 */

const EMAIL_PATTERN =
  /[a-z0-9._%+-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+/i;

/** 주민등록번호 형식 (실제 유효성 검증은 하지 않음) */
const RRN_PATTERN =
  /\b\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[-\s]?[1-4]\d{6}\b/;

const ACCOUNT_CONTEXT_PATTERN =
  /(?:계좌|통장|입금|송금|무통장|가상계좌|은행)/u;

const ACCOUNT_NUMBER_PATTERN =
  /\b\d{3,4}[-\s]?\d{2,4}[-\s]?\d{4,7}\b/;

const ADDRESS_DETAIL_PATTERN =
  /(?:\d{1,5}\s*동\s*\d{1,5}\s*호|\d{1,5}\s*호\s*(?:[가-힣]{2,8}\s*)?(?:아파트|APT|apt)|(?:아파트|APT|apt)\s*[가-힣\w]{2,12}\s*\d{1,5}\s*호)/u;

const COORD_KEYWORD_PATTERN =
  /(?:위도|경도|좌표|gps|latitude|longitude|lat\s*[:=]|lng\s*[:=])/i;

/** 대한민국 인근 위·경도 쌍 (게시 본문에 그대로 올리는 경우) */
const KOREA_COORD_PAIR =
  /(?:^|[^\d.])(3[3-9]\.\d{4,}|4[0-2]\.\d{4,})[^\d.\n]{1,24}(1(2[4-9]|3[0-2])\.\d{4,})(?:[^\d.]|$)/;

const MESSENGER_INVITE_PATTERN =
  /(?:오픈\s*카톡|오픈카톡|카톡\s*방|텔레\s*방|telegram\.me|t\.me\/|discord\.gg|카카오톡\s*id|카톡\s*id)\s*[:\s@]?[\w가-힣]{3,}/iu;

export type PiiHit =
  | "email"
  | "rrn"
  | "account"
  | "address_detail"
  | "coordinates"
  | "messenger_invite";

export function getPiiViolation(text: string): PiiHit | null {
  const raw = text.trim();
  if (!raw) return null;

  if (EMAIL_PATTERN.test(raw)) return "email";
  if (RRN_PATTERN.test(raw)) return "rrn";

  if (ACCOUNT_CONTEXT_PATTERN.test(raw) && ACCOUNT_NUMBER_PATTERN.test(raw)) {
    return "account";
  }

  if (ADDRESS_DETAIL_PATTERN.test(raw)) return "address_detail";

  if (COORD_KEYWORD_PATTERN.test(raw) && /\d+\.\d{3,}/.test(raw)) {
    return "coordinates";
  }
  if (KOREA_COORD_PAIR.test(raw)) return "coordinates";

  if (MESSENGER_INVITE_PATTERN.test(raw)) return "messenger_invite";

  return null;
}

export function piiMessage(hit: PiiHit): string {
  switch (hit) {
    case "email":
      return "이메일 등 연락처는 개인정보 보호를 위해 등록할 수 없습니다.";
    case "rrn":
      return "주민등록번호 등 고유식별정보는 등록할 수 없습니다.";
    case "account":
      return "계좌번호는 개인정보로 등록할 수 없습니다.";
    case "address_detail":
      return "동·호수 등 상세 주소는 개인정보로 등록할 수 없습니다.";
    case "coordinates":
      return "GPS·좌표 등 정확한 위치 정보는 등록할 수 없습니다.";
    case "messenger_invite":
      return "메신저 초대·ID는 개인 연락 수단으로 등록할 수 없습니다.";
  }
}