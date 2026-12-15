import { ImageResponse } from "next/og";

export const alt = "AFRIKVITAE";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "linear-gradient(145deg, #0042AD 0%, #1459D9 55%, #0C0E15 100%)",
        color: "#FFFFFF",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          fontSize: 72,
          fontWeight: 700,
          letterSpacing: "-0.02em",
        }}
      >
        AFRIKVITAE
      </div>
      <div
        style={{
          marginTop: 24,
          fontSize: 32,
          maxWidth: 800,
          lineHeight: 1.35,
          opacity: 0.92,
        }}
      >
        Les expertises africaines à portée de main
      </div>
    </div>,
    { ...size },
  );
}
