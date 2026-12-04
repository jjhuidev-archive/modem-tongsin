import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0000aa",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="160"
          height="160"
          viewBox="0 0 32 32"
          shapeRendering="crispEdges"
        >
          <rect x="1" y="1" width="30" height="30" fill="none" stroke="#55ffff" />
          <rect x="3" y="3" width="26" height="26" fill="none" stroke="#aaaaaa" />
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
        </svg>
      </div>
    ),
    { ...size },
  );
}