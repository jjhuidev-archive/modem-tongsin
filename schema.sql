-- 모뎀통신(modem-tongsin) — Supabase PostgreSQL 스키마

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_code TEXT NOT NULL,
  author_nickname TEXT NOT NULL,
  session_hash TEXT NOT NULL,
  body TEXT NOT NULL CHECK (char_length(body) >= 2 AND char_length(body) <= 250),
  expires_at TIMESTAMPTZ NOT NULL,
  report_count INT NOT NULL DEFAULT 0 CHECK (report_count >= 0),
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS post_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  reporter_session_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT post_reports_unique_per_session UNIQUE (post_id, reporter_session_hash)
);

-- 활성 글 목록 조회 (region + 최신순)
CREATE INDEX IF NOT EXISTS idx_posts_region_list
  ON posts (region_code, created_at DESC)
  WHERE is_hidden = false;

-- 만료 청소 배치
CREATE INDEX IF NOT EXISTS idx_posts_expires_at ON posts (expires_at);

-- 세션별 최근 작성 (도배 방지 쿨타임 조회)
CREATE INDEX IF NOT EXISTS idx_posts_session_created
  ON posts (session_hash, created_at DESC);

-- region_code: KR-ALL-PLAZA 또는 행정안전부 10자리 법정동코드(읍·면·동)
COMMENT ON TABLE posts IS '위치 채널별 휘발성 익명 게시글';
COMMENT ON TABLE post_reports IS '게시글 신고 (세션 해시당 1회)';

CREATE TABLE IF NOT EXISTS notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  pinned BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notices_list
  ON notices (pinned DESC, created_at DESC);

COMMENT ON TABLE notices IS '사이트 공지 (관리자·Table Editor에서만 작성 권장)';

-- API(service_role·anon)에서 테이블 접근 허용 — RLS는 서버(service_role) 경유만 쓰므로 비활성
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;

GRANT ALL ON TABLE public.posts TO service_role;
GRANT ALL ON TABLE public.post_reports TO service_role;
GRANT ALL ON TABLE public.notices TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.posts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.post_reports TO anon, authenticated;
GRANT SELECT ON TABLE public.notices TO anon, authenticated;

ALTER TABLE public.posts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices DISABLE ROW LEVEL SECURITY;