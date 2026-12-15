import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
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
          fontSize: 340,
          fontWeight: 800,
          position: "relative",
        }}
      >
        五
        <div
          style={{
            position: "absolute",
            right: 72,
            top: 72,
            width: 56,
            height: 56,
            borderRadius: 999,
            background: "#bb5555",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
