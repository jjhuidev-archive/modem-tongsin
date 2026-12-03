/**
 * 게시글·닉네임용 문자열 정규화 및 금칙/불법 콘텐츠 검사.
 * 공백·기호 분리, 반복 문자, 간단 영문 leet 등 우회를 줄인 뒤 부분 일치·패턴으로 차단합니다.
 */

const SEPARATOR_RE =
  /[\s\u200b\u200c\u200d\u2060\ufeff\u00a0\u00b7·.,\-_=*~!@#$%^&()+[\]{}|\\/:";'<>?`'"…、。★☆♥♡`]/g;

const LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "2": "z",
  "3": "e",
  "4": "a",
  "5": "s",
  "6": "g",
  "7": "t",
  "8": "b",
  "9": "g",
  "@": "a",
  $: "s",
  "!": "i",
};

/** 자모·초성 욕설/비하 축약 */
const JAMO_BANNED = [
  "ㅅㅂ",
  "ㅆㅂ",
  "ㅂㅅ",
  "ㅈㄹ",
  "ㅁㅊ",
  "ㅄ",
  "ㅗㅜㅑ",
  "ㅗㅜㅏ",
  "ㅂㄹ",
  "ㄲㅈ",
  "ㅆㄹ",
  "ㅈ같",
  "ㅄ같",
];

const BANNED_PROFANITY = [
  "시발",
  "씨발",
  "시바",
  "씨바",
  "시방",
  "씨방",
  "시벌",
  "씨벌",
  "쉬발",
  "쉬벌",
  "tlqkf",
  "병신",
  "벼신",
  "븅신",
  "빙신",
  "병쉰",
  "개새",
  "개색",
  "개세",
  "개쉐",
  "지랄",
  "닝기",
  "니기",
  "니미",
  "엠창",
  "애미",
  "애비",
  "썅",
  "좆",
  "존나",
  "존만",
  "씹",
  "개같",
  "쌍놈",
  "쌍년",
  "개년",
  "보지",
  "자지",
  "섹스",
  "야동",
  "포르노",
  "fuck",
  "fuk",
  "fvck",
  "shit",
  "sht",
  "bitch",
  "asshole",
  "bastard",
  "nigger",
  "nigga",
  "retard",
  "whore",
  "slut",
];

/** 단독 등장 시 차단 (일상·지명과 겹치기 쉬운 단어는 넣지 않음) */
const BANNED_ILLEGAL = [
  "마약",
  "대마초",
  "필로폰",
  "코카인",
  "헤로인",
  "엑스터시",
  "메스암페타민",
  "환각제",
  "불법총기",
  "총기판매",
  "실탄",
  "살인청부",
  "살인의뢰",
  "청부살인",
  "아동야동",
  "아동포르노",
  "성매매",
  "유흥알선",
  "조건만남",
  "보이스피싱",
  "보이스 피싱",
  "사기조직",
  "불법대출",
  "사금융",
  "폭탄제조",
  "폭발물",
  "인신매매",
];

const TRADE_HINT =
  "구매|구입|판매|거래|삽니다|살게요|살아요|구해요|구합니다|구함|팝니다|양도|흡입|복용|급처";

/** 불법 거래·모집 문맥 (정규화된 문자열 기준) */
const ILLEGAL_CONTEXT_PATTERNS: RegExp[] = [
  new RegExp(`(?:${TRADE_HINT}).{0,16}(?:마약|대마초|필로폰|코카인|헤로인|총기|실탄|불법)`, "u"),
  new RegExp(`(?:마약|대마초|필로폰|코카인|헤로인|총기|실탄).{0,16}(?:${TRADE_HINT})`, "u"),
  /** 마약 은어·아이스 음료와 구분: 거래·복용 맥락 있을 때만 */
  new RegExp(`(?:아이스|얼음).{0,12}(?:${TRADE_HINT})`, "u"),
  new RegExp(`(?:${TRADE_HINT}).{0,12}(?:아이스|얼음)`, "u"),
  /** 대마도(지명) 제외 */
  /대마(?!도)[\p{L}\p{N}]{0,12}(?:흡연|흡입|복용|재배|판매|구매|구해)/u,
  /(?:텔레|telegram|텔그|텔방|오픈채팅|오픈카톡|카톡방).{0,20}(?:마약|대마|총|불법|대출|피싱)/iu,
  /(?:살인|폭력).{0,8}(?:청부|의뢰|해줘|부탁)/u,
  /(?:미성년|아동).{0,8}(?:야동|영상|사진|노출)/u,
  /** 테러·폭발은 모의·제조·조장 문맥만 */
  /(?:테러|폭발물|폭탄).{0,10}(?:제조|만들|조장|예고|계획|하겠)/u,
];

const URL_EVASION_PATTERNS: RegExp[] = [
  /h\s*t\s*t\s*p[s]?\s*:/i,
  /hxxps?:/i,
  /\bwww\s*[.\s]\s*\S+/i,
];

const PHONE_EVASION_PATTERN =
  /(?:0\s*[1-9]\s*\d\s*){2,}\s*\d{3,4}\s*\d{4}/;

function applyLeet(s: string): string {
  return [...s].map((c) => LEET_MAP[c] ?? c).join("");
}

/** 공백·기호 제거, leet 치환, 동일 문자 연속 축소(시이이발 → 시발) */
export function normalizeForModeration(input: string): string {
  let s = input.normalize("NFKC").toLowerCase();
  s = s.replace(SEPARATOR_RE, "");
  s = applyLeet(s);
  s = s.replace(/(.)\1+/g, "$1");
  return s;
}

function containsJamoSlur(raw: string): boolean {
  const compact = raw.normalize("NFKC").toLowerCase().replace(SEPARATOR_RE, "");
  for (const p of JAMO_BANNED) {
    if (compact.includes(p)) return true;
  }
  const jamoOnly = compact.replace(/[^\u3131-\u318E]/g, "");
  for (const p of JAMO_BANNED) {
    if (jamoOnly.includes(p)) return true;
  }
  return false;
}

function includesAny(normalized: string, words: readonly string[]): boolean {
  for (const word of words) {
    const w = word.toLowerCase();
    if (normalized.includes(w)) return true;
  }
  return false;
}

export type ModerationHit = "profanity" | "illegal" | "url_evasion" | "phone_evasion";

export function getModerationViolation(text: string): ModerationHit | null {
  const raw = text;
  const normalized = normalizeForModeration(raw);

  if (containsJamoSlur(raw)) return "profanity";

  for (const re of URL_EVASION_PATTERNS) {
    if (re.test(raw)) return "url_evasion";
  }
  if (PHONE_EVASION_PATTERN.test(raw.replace(SEPARATOR_RE, " "))) {
    return "phone_evasion";
  }

  if (includesAny(normalized, BANNED_PROFANITY)) return "profanity";
  if (includesAny(normalized, BANNED_ILLEGAL)) return "illegal";

  for (const re of ILLEGAL_CONTEXT_PATTERNS) {
    if (re.test(normalized)) return "illegal";
  }

  return null;
}

export function moderationMessage(hit: ModerationHit, forNickname: boolean): string {
  if (forNickname) {
    if (hit === "profanity") return "닉네임에 금칙어가 포함되어 있습니다.";
    return "닉네임에 허용되지 않는 내용이 포함되어 있습니다.";
  }
  switch (hit) {
    case "profanity":
      return "금칙어가 포함되어 전송이 차단되었습니다.";
    case "illegal":
      return "불법·유해 내용으로 전송이 차단되었습니다.";
    case "url_evasion":
      return "외부 URL은 보안상 등록할 수 없습니다.";
    case "phone_evasion":
      return "전화번호 형식의 내용은 등록할 수 없습니다.";
  }
}