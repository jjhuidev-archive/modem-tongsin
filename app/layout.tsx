import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "모뎀통신 | 위치 기반 휘발성 익명 채널",
  description:
    "90년대 PC통신 감성의 위치 기반 휘발성 익명 채널톡(게시판형) 웹 애플리케이션",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" data-theme="classic">
      <body>{children}</body>
    </html>
  );
}