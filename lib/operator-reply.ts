/** 동네지기 키워드 봇 (LLM 없음 · `/봇` 명령으로만 호출) */

import { formatKstClock } from "@/lib/time";

const HELLOS = /(?:안녕|hello|hi|하이|반가)/i;
const HELP = /(?:도움말|help|\?|명령)/i;
const TIME = /(?:몇\s*시|시간|지금\s*몇)/i;
const BPS = /(?:bps|속도|회선|모뎀|14\.?4|56k)/i;
const QUOTE =
  /(?:명언|격언|속담|고사성어|인생|위로|힐링|quote|wisdom|한\s*줄|조언)/i;
const PROVERB_ONLY = /(?:^|\s)속담(?:\s|$)|속담만/i;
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
  ["하늘은 스스로 돕는 자를 돕는다.", "속담"],
  ["시작이 반이다.", "속담"],
  ["백지장도 맞들면 낫다.", "속담"],
  ["가는 말이 고와야 오는 말이 곱다.", "속담"],
  ["티끌 모아 태산.", "속담"],
  ["고생 끝에 낙이 온다.", "속담"],
  ["세 살 버릇 여든까지 간다.", "속담"],
  ["등잔 밑이 어둡다.", "속담"],
  ["원숭이도 나무에서 떨어진다.", "속담"],
  ["호랑이도 제 말 하면 온다.", "속담"],
  ["소 잃고 외양간 고친다.", "속담"],
  ["열 번 찍어 안 넘어가는 나무 없다.", "속담"],
  ["말 한 마디에 천 냥 빚을 갚는다.", "속담"],
  ["하늘이 무너져도 솟아날 구멍이 있다.", "속담"],
  ["개구리 올챙이 적 생각 못 한다.", "속담"],
  ["낮말은 새가 듣고 밤말은 쥐가 듣는다.", "속담"],
  ["친구 따라 강남 간다.", "속담"],
  ["금강산도 식후경.", "속담"],
  ["뛰는 놈 위에 나는 놈 있다.", "속담"],
  ["도둑이 제 발 저린다.", "속담"],
  ["물에 빠진 놈 구하려다 줄까지 끊는다.", "속담"],
  ["식은 죽 먹기.", "속담"],
  ["꿩 먹고 알 먹고.", "속담"],
  ["다 된 밥에 재 뿌리기.", "속담"],
  ["우물을 파도 한 우물을 파라.", "속담"],
  ["백문이 불여일견.", "고사성어"],
  ["온고지신.", "고사성어"],
  ["설상가상.", "고사성어"],
  ["자업자득.", "고사성어"],
  ["전화위복.", "고사성어"],
];

const DEFAULT_REPLY = [
  "모르겠어요. `/봇 도움말` 로 명령 목록을 보세요.",
  "회선 상태 양호. 본문은 F5로 갱신하세요.",
  "ㅋㅋ 알겠음. 동네지기는 `/봇` 뒤 키워드만 알아들어요.",
  "…(잡음)… `/봇` 명령으로 다시 한 번만요.",
];

const BOT_INVOCATION = /^\/봇\s*([\s\S]*)$/;

export const OPERATOR_NICK = "동네지기";

function formatWisdomLine(text: string, author: string): string {
  if (author === "—") return `「${text}」`;
  return `「${text}」 — ${author}`;
}

function pickFromPool(
  pool: ReadonlyArray<readonly [text: string, author: string]>
): string {
  const [text, author] = pool[Math.floor(Math.random() * pool.length)]!;
  return formatWisdomLine(text, author);
}

const PROVERB_POOL = LIFE_QUOTES.filter(([, author]) =>
  /^(속담|고사성어)$/.test(author)
);

function pickWisdom(payload: string): string {
  if (PROVERB_ONLY.test(payload) && PROVERB_POOL.length > 0) {
    return pickFromPool(PROVERB_POOL);
  }
  return pickFromPool(LIFE_QUOTES);
}

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

/**
 * 사용자 글에 대한 동네지기 답글 본문. `/봇` 명령이 아니면 null.
 */
export function getOperatorReply(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  if (/^[○※[]/.test(text)) return null;

  const invocation = text.match(BOT_INVOCATION);
  if (!invocation) return null;

  const payload = (invocation[1] ?? "").trim();
  if (!payload) {
    return (
      "동네지기입니다. 예) `/봇 안녕` · `/봇 날씨` · `/봇 명언` · `/봇 속담` · `/봇 도움말`"
    );
  }

  if (HELLOS.test(payload)) {
    return "안녕하세요. 동네지기입니다. `/봇 명언`·`/봇 속담`·`/봇 도움말` 처럼 쓰면 됩니다.";
  }
  if (HELP.test(payload)) {
    return (
      "[도움말] `/봇 안녕` | `/봇 날씨` | `/봇 몇시` | `/봇 회선` | `/봇 명언` | `/봇 속담` | `/봇 도움말`\n" +
      "※ 명언·속담·고사성어·위로 등 한 줄도 `/봇 명언` 으로 나옵니다.\n" +
      "※ 일반 채팅에는 봇이 끼어들지 않습니다. 자동 날씨는 SYSTEM 공지입니다."
    );
  }
  if (QUOTE.test(payload)) return pickWisdom(payload);
  if (TIME.test(payload)) {
    return `접속 시각 기준 ${formatKstClock(new Date(), { showSeconds: false })} KST 입니다.`;
  }
  if (BPS.test(payload)) {
    return "협상 속도 14400 bps · V.32bis · CRC OK. (화면 하단 표시 참고)";
  }
  if (WEATHER.test(payload)) {
    return "날씨 요약은 WX 패널 · F4 주간/오늘 · F5 갱신. 채널 SYSTEM 공지도 참고하세요.";
  }
  if (FAREWELL.test(payload)) {
    return "ㅂㅇ. 회선은 유지됩니다.";
  }
  if (payload.length <= 2) return "음… `/봇` 뒤에 조금만 더 적어 주세요.";
  if (Math.random() < 0.22) return pickWisdom(payload);
  return pickRandom(DEFAULT_REPLY);
}