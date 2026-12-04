import { ImageResponse } from "next/og";

export const ogImageSize = { width: 1200, height: 630 };
export const ogImageContentType = "image/png";
export const ogImageAlt =
  "모뎀통신 — 90년대 PC통신 감성의 위치 기반 휘발성 익명 채널";

async function loadFont() {
  const res = await fetch(
    "https://fonts.gstatic.com/s/nanumgothiccoding/v27/8QIYdjzHisX_8vv59_xMxtPFW4IXROws8xgecsU.ttf",
  );
  if (!res.ok) return null;
  return res.arrayBuffer();
}

export async function createBrandOgImage() {
  const fontData = await loadFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#0000aa",
          fontFamily: fontData ? "BrandFont" : "monospace",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 24px",
            height: 40,
            background: "#aaaaaa",
            color: "#0000aa",
            fontSize: 18,
            fontWeight: 700,
          }}
        >
          <span>모뎀통신.exe</span>
          <span style={{ letterSpacing: 2 }}>□□□</span>
        </div>
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: 24,
            border: "4px solid #55ffff",
            padding: 4,
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 40,
              border: "4px solid #aaaaaa",
            }}
          >
          <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
            <svg
              width="220"
              height="220"
              viewBox="0 0 32 32"
              shapeRendering="crispEdges"
            >
              <rect width="32" height="32" fill="#000080" />
              <rect
                x="7"
                y="14"
                width="18"
                height="11"
                fill="#000080"
                stroke="#aaaaaa"
              />
              <rect x="9" y="16" width="2" height="2" fill="#55ff55" />
              <rect x="12" y="16" width="2" height="2" fill="#ffff55" />
              <rect x="15" y="16" width="2" height="2" fill="#55ffff" />
              <rect x="18" y="16" width="4" height="2" fill="#ffffff" />
              <rect x="22" y="5" width="2" height="1" fill="#55ffff" />
              <rect x="25" y="5" width="2" height="1" fill="#55ffff" />
              <rect x="28" y="5" width="2" height="1" fill="#55ffff" />
              <rect x="19" y="7" width="2" height="1" fill="#55ffff" />
              <rect x="22" y="7" width="2" height="1" fill="#55ffff" />
              <rect x="25" y="7" width="2" height="1" fill="#55ffff" />
              <rect x="28" y="7" width="2" height="1" fill="#55ffff" />
              <rect x="16" y="9" width="2" height="1" fill="#55ffff" />
              <rect x="19" y="9" width="2" height="1" fill="#55ffff" />
              <rect x="22" y="9" width="2" height="1" fill="#55ffff" />
              <rect x="25" y="9" width="2" height="1" fill="#55ffff" />
            </svg>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 16,
                maxWidth: 640,
              }}
            >
              <div
                style={{
                  fontSize: 72,
                  fontWeight: 700,
                  color: "#55ffff",
                  lineHeight: 1.1,
                }}
              >
                모뎀통신
              </div>
              <div
                style={{
                  fontSize: 28,
                  color: "#ffffff",
                  lineHeight: 1.4,
                }}
              >
                90년대 PC통신 감성의 위치 기반 휘발성 익명 채널
              </div>
              <div style={{ fontSize: 22, color: "#ffff55" }}>
                DIAL-UP CONNECTING...
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>
    ),
    {
      ...ogImageSize,
      fonts: fontData
        ? [{ name: "BrandFont", data: fontData, weight: 700, style: "normal" }]
        : [],
    },
  );
}