import Link from "next/link";
import { SAFETY_NOTICE_LINES } from "@/lib/safety-copy";
import styles from "@/styles/retro.module.css";

export const metadata = {
  title: "이용·개인정보 안내 | 모뎀통신",
  description: "모뎀통신 개인정보·위치·게시 안내",
};

export default function PrivacyPage() {
  return (
    <main className={styles.legalPage}>
      <p className={styles.legalPagePath}>C:\MODEM\DOCS\PRIVACY.TXT</p>
      <h1 className={styles.legalPageTitle}>이용·개인정보 안내</h1>
      <ul className={styles.safetyNoticeList}>
        {SAFETY_NOTICE_LINES.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <section className={styles.legalSection}>
        <h2>위치 정보</h2>
        <p>
          채널 선택을 위해 기기 GPS를 쓸 수 있습니다. 좌표는 클라이언트에서
          행정구역(법정동) 코드로만 바뀌고, 게시글 본문이나 프로필에 저장되지
          않습니다. 날씨·미세먼지 조회 시에만 서버로 좌표가 전달되며, 해당
          요청 처리에 필요한 범위에서만 사용됩니다.
        </p>
      </section>
      <section className={styles.legalSection}>
        <h2>게시물</h2>
        <p>
          작성자는 익명 닉네임으로 표시됩니다. 게시물에는 표시된 만료 시간이
          지나면 자동 삭제를 목표로 합니다. 법령상 보관이 필요한 경우 또는
          운영상 필요한 최소한의 로그가 남을 수 있습니다.
        </p>
      </section>
      <section className={styles.legalSection}>
        <h2>문의</h2>
        <p>
          서비스 운영자에게 연락할 방법이 공개되어 있다면 해당 채널을
          이용해 주세요.
        </p>
      </section>
      <p className={styles.legalBack}>
        <Link href="/" className={styles.inlineLink}>
          [← 채널로 돌아가기]
        </Link>
      </p>
    </main>
  );
}