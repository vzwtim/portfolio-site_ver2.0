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
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f5f5f5",
          color: "#232024",
          fontSize: 120,
          fontWeight: 800,
          position: "relative",
        }}
      >
        五
        <div
          style={{
            position: "absolute",
            right: 25,
            top: 25,
            width: 20,
            height: 20,
            borderRadius: 999,
            background: "#bb5555",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
