-- "permission denied for table posts" 일 때 SQL Editor에서 한 번 실행
-- (테이블은 이미 만들어진 상태를 가정)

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