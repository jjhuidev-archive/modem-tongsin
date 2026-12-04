/** Supabase/PostgREST 오류를 사용자·개발자용 한국어 메시지로 변환 */
export function formatSupabaseClientError(message: string): string {
  if (
    message.includes("Could not find the table") &&
    message.includes("schema cache")
  ) {
    return (
      "Supabase에 테이블이 없습니다. 대시보드 → SQL Editor에서 프로젝트 루트 schema.sql 전체를 실행한 뒤, 개발 서버를 다시 켜 주세요."
    );
  }
  if (message.includes("permission denied for table")) {
    return (
      "Supabase 테이블 권한이 없습니다. SQL Editor에서 supabase/fix-permissions.sql 을 실행하세요. .env.local 의 SUPABASE_SERVICE_ROLE_KEY 가 service_role(또는 secret) 키인지도 확인하세요."
    );
  }
  return message;
}