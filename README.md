# 모뎀통신 (modem-tongsin)

90년대 PC통신·초기 웹 게시판 감성의 **위치 기반 휘발성 익명 채널** (Next.js App Router).

## 채널 코드 (행정안전부 법정동코드)

- `region_code`는 **`KR-ALL-PLAZA`** 또는 **10자리 법정동코드** (읍·면·동 단위, `XXXXXXXXXX`)
- 데이터: [행정표준코드관리시스템](https://www.code.go.kr/stdcode/regCodeL.do) 법정동코드 전체자료

```bash
npm run build:bjdong:fetch   # code.go.kr에서 TXT 다운로드 (최초 1회)
npm run build:bjdong       # public/data/bjdong/*.json 생성 (현행 읍면동 약 5,000건)
```

## 로컬 실행

```bash
npm install
npm run dev
```

`NEXT_PUBLIC_SUPABASE_URL`이 없으면 **인메모리 Mock DB**로 동작합니다 (`MOCK DB` 배지 표시).

## Supabase 연결

자세한 순서: [`supabase/README.md`](./supabase/README.md) (공지 `notices` + 채널 메시지 `posts`).

1. **API 키를 복사한 그 프로젝트**에서 `schema.sql`을 SQL Editor에 붙여 실행
2. (선택) `supabase/seed-notice.sql`로 샘플 공지 1건
3. `.env.example`을 참고해 `.env.local` 작성 후 `npm run dev` 재시작:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
CRON_SECRET=
```

## Vercel 배포

- `vercel.json` Cron (Hobby: 각 job은 **하루 1회**만 가능, Pro에서만 같은 경로를 여러 시각에 반복 가능)
  - `0 0 * * *` → `GET /api/cron/cleanup` (00:00 UTC)
  - `0 3 * * *` → `GET /api/cron/system-broadcast` (12:00 KST). Pro 예시: `0 22,3,9,13 * * *` (07·12·18·22 KST)
- Vercel 환경변수에 `CRON_SECRET` 설정 후, Cron 요청 시 `Authorization: Bearer <CRON_SECRET>` 또는 `x-cron-secret` 헤더 사용

## 주요 경로

| 경로 | 설명 |
|------|------|
| `/api/notices` | 공지 목록(GET, `?page=1`) |
| `/api/posts` | 글 목록(GET) · 작성(POST) |
| `/api/posts/[id]/report` | 신고 |
| `/api/cron/cleanup` | 만료 글 삭제 (최대 500건) |
| `/api/cron/system-broadcast` | 전 채널 동일 SYSTEM 날씨 한 줄 (배포 기본: 12:00 KST 1회 / Pro에서 07·12·18·22 KST 가능) |