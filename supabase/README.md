# Supabase 3단계 (공지 + 채널 메시지)

API 키(`.env.local`)는 **어느 Supabase 프로젝트** 것인지와 **SQL을 실행한 프로젝트**가 같아야 합니다.

## 1. 테이블 만들기 (필수, 한 번)

1. [Supabase 대시보드](https://supabase.com/dashboard) → **지금 키를 복사한 그 프로젝트** 선택
2. 왼쪽 **SQL Editor** → **New query**
3. 저장소 **`schema.sql`** 파일 내용 **전부** 붙여넣기 → **Run**

`posts`(채널 메시지), `post_reports`, `notices`(공지) 가 생깁니다.

**`permission denied for table posts`** 가 나오면 → **`fix-permissions.sql`** 을 SQL Editor에서 실행하세요.

## 2. 샘플 공지 (선택)

같은 SQL Editor에서 `supabase/seed-notice.sql` 내용 실행 → 상단 【공지】 한 줄이 보입니다.

## 3. 로컬 앱

```bash
npm run dev
```

| 기능 | 사용 방법 |
|------|-----------|
| **메시지** | 앱 하단 입력창에 글 작성 → `posts` 테이블 |
| **공지** | Supabase **Table Editor → notices** 에 행 추가 (운영용) |

MOCK DB 배지가 없고, 글 전송·새로고침이 되면 연동 완료입니다.