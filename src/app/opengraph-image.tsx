import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OGImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "linear-gradient(135deg, #18181b 0%, #27272a 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "system-ui",
      }}
    >
      <div
        style={{
          width: 120,
          height: 120,
          borderRadius: 24,
          background: "#3f3f46",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 32,
          fontSize: 64,
          fontWeight: 700,
          color: "#fafafa",
        }}
      >
        B
      </div>
      <div
        style={{
          fontSize: 72,
          fontWeight: 700,
          color: "#fafafa",
          letterSpacing: -2,
          marginBottom: 16,
        }}
      >
        BeyondLGTM
      </div>
      <div
        style={{
          fontSize: 32,
          color: "#a1a1aa",
          fontWeight: 400,
        }}
      >
        Engineering Judgment Practice
      </div>
    </div>,
    { ...size },
  );
}
