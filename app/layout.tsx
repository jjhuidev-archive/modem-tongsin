import type { Metadata, Viewport } from "next";
import { PreventBrowserZoom } from "@/components/PreventBrowserZoom";
import "./globals.css";

const siteTitle = "모뎀통신 | 위치 기반 휘발성 익명 채널";
const siteDescription =
  "90년대 PC통신 감성의 위치 기반 휘발성 익명 채널톡(게시판형) 웹 애플리케이션";

function siteUrl(): URL | undefined {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return new URL(explicit);
  const vercel = process.env.VERCEL_URL;
  if (vercel) return new URL(`https://${vercel}`);
  if (process.env.NODE_ENV === "development") {
    return new URL("http://localhost:3000");
  }
  return undefined;
}

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: siteTitle,
  description: siteDescription,
  applicationName: "모뎀통신",
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    type: "website",
    locale: "ko_KR",
    siteName: "모뎀통신",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" data-theme="classic">
      <body>
        <PreventBrowserZoom />
        {children}
      </body>
    </html>
  );
}