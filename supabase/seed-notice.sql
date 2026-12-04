-- schema.sql · fix-permissions.sql 실행 후: 첫 공지 테스트 1건
INSERT INTO notices (title, body, pinned)
VALUES (
  '[테스트] 공지사항 게시판 연결 확인',
  '○ 모뎀통신 공지 게시판입니다. 이 글이 보이면 DB·API 연동이 정상입니다.

○ 채널 메시지: 왼쪽 채널 선택 후 하단 입력창에서 작성 (휘발·익명)
○ 운영 공지: Supabase Table Editor → notices 에서만 등록

○ 통신 매너
  · 개인정보·연락처·주소 게시 금지
  · 날씨·동네 소식 위주로 가볍게

문의·피드백은 광장(KR-ALL-PLAZA) 채널에 짧게 남겨 주세요.
— SYSOP',
  true
);