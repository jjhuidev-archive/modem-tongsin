/** OPERATOR 키워드 봇 (LLM 없음 · 고정 명언 풀) */

const HELLOS = /(?:안녕|hello|hi|하이|반가)/i;
const HELP = /(?:도움말|help|\?|명령)/i;
const TIME = /(?:몇\s*시|시간|지금\s*몇)/i;
const BPS = /(?:bps|속도|회선|모뎀|14\.?4|56k)/i;
const QUOTE =
  /(?:명언|격언|인생|위로|힐링|quote|wisdom|한\s*줄|조언)/i;
const WEATHER = /(?:날씨|weather|wx)/i;
const FAREWELL = /(?:잘\s*가|bye|ㅂㅇ|퇴장)/i;

const LIFE_QUOTES: ReadonlyArray<readonly [text: string, author: string]> = [
  ["천 리 길도 한 걸음부터.", "노자"],
  ["오늘 할 일을 내일로 미루지 말라.", "벤자민 프랭클린"],
  ["당신이 할 수 있다고 믿든 없다고 믿든, 당신 말이 맞다.", "헨리 포드"],
  ["실패는 성공의 어머니이다.", "토마스 에디슨"],
  ["가장 어두운 밤도 끝나고, 해는 뜬다.", "빅토르 위고"],
  ["삶이 있는 한 희망은 있다.", "키케로"],
  ["자신을 알라.", "소크라테스"],
  ["지금 여기가 가장 젊은 날이다.", "—"],
  ["천천히 가도 괜찮다. 멈추지만 않으면 된다.", "—"],
  ["행복은 나눌수록 커진다.", "—"],
  [
    "인생은 자전거를 타는 것과 같다. 균형을 잃지 않으려면 움직여야 한다.",
    "알베르트 아인슈타인",
  ],
  ["어제는 지나갔고, 내일은 아직 오지 않았다. 오늘에 충실하라.", "—"],
  ["작은 친절이 큰 빛을 만든다.", "—"],
  ["두려움 뒤에 기회가 있다.", "—"],
  ["넘어져도 괜찮다. 다시 일어나면 된다.", "—"],
  ["꿈을 꾸는 자만이 본다.", "존 레넌"],
  ["인내는 쓰지만 그 열매는 달다.", "아리스토텔레스"],
  ["네 안의 불꽃을 믿어라.", "—"],
  ["모든 길은 저마다 가치가 있다.", "—"],
  ["고개 숙이지 마라. 별을 보려면.", "—"],
];

const DEFAULT_REPLY = [
  "여기선 짧게만 됩니다. `날씨` / `도움말` / `명언` / `안녕` 정도만요.",
  "회선 상태 양호. 본문은 F5로 갱신하세요.",
  "ㅋㅋ 알겠음. 운영자 봇은 키워드만 알아들어요.",
  "…(잡음)… 다시 한 번만요.",
];

export const OPERATOR_NICK = "OPERATOR";

function pickLifeQuote(): string {
  const [text, author] =
    LIFE_QUOTES[Math.floor(Math.random() * LIFE_QUOTES.length)]!;
  if (author === "—") return `「${text}」`;
  return `「${text}」 — ${author}`;
}

function formatKstClock(): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

/**
 * 사용자 글에 대한 OPERATOR 답글 본문. 답글 불필요 시 null.
 */
export function getOperatorReply(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  if (/^[○※[]/.test(text)) return null;

  if (HELLOS.test(text)) {
    return "안녕하세요. OPERATOR 입니다. `날씨`·`도움말`·`명언` 치면 됩니다.";
  }
  if (HELP.test(text)) {
    return (
      "[도움말] 안녕 | 날씨 | 몇시 | 회선(bps) | 명언 | 도움말\n" +
      "※ 자동 날씨는 SYSTEM 이 주기적으로 올립니다."
    );
  }
  if (QUOTE.test(text)) return pickLifeQuote();
  if (TIME.test(text)) {
    return `접속 시각 기준 ${formatKstClock()} KST 입니다.`;
  }
  if (BPS.test(text)) {
    return "협상 속도 14400 bps · V.32bis · CRC OK. (화면 하단 표시 참고)";
  }
  if (WEATHER.test(text)) {
    return "날씨 요약은 우측 WX 패널 · F4 갱신. 채널 SYSTEM 공지도 참고하세요.";
  }
  if (FAREWELL.test(text)) {
    return "ㅂㅇ. 회선은 유지됩니다.";
  }
  if (text.length <= 2) return "음… 두 글자만으론 모르겠어요.";
  if (Math.random() < 0.22) return pickLifeQuote();
  return pickRandom(DEFAULT_REPLY);
}