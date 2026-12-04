const MIN = 60_000;
const HOUR = 60 * MIN;

type KstClockOptions = {
  showSeconds?: boolean;
};

/** Asia/Seoul 24h clock */
export function formatKstClock(
  now = new Date(),
  { showSeconds = true }: KstClockOptions = {}
): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    ...(showSeconds ? { second: "2-digit" as const } : {}),
    hour12: false,
  }).format(now);
}

export function formatRelativeTime(iso: string, now = Date.now()): string {
  const then = new Date(iso).getTime();
  const diff = Math.max(0, now - then);

  if (diff < MIN) return "방금 전";
  if (diff < HOUR) return `${Math.floor(diff / MIN)}분 전`;
  if (diff < 24 * HOUR) return `${Math.floor(diff / HOUR)}시간 전`;
  return `${Math.floor(diff / (24 * HOUR))}일 전`;
}

export function formatRemainingTime(iso: string, now = Date.now()): string {
  const expires = new Date(iso).getTime();
  const diff = expires - now;

  if (diff <= 0) return "소멸됨";
  if (diff < MIN) return "곧 소멸";

  const hours = Math.floor(diff / HOUR);
  const minutes = Math.floor((diff % HOUR) / MIN);

  if (hours > 0) {
    return `${hours}시간 ${minutes}분 후 소멸`;
  }
  return `${minutes}분 후 소멸`;
}