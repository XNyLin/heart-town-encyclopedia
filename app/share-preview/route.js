import { ImageResponse } from "next/og";

export const runtime = "edge";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", flexDirection: "column", justifyContent: "center", padding: 76, background: "#f1f5e9", color: "#203b32", fontFamily: "sans-serif" }}>
        <div style={{ position: "absolute", right: -100, top: -130, width: 520, height: 520, borderRadius: 260, background: "#d6e7cb", display: "flex" }} />
        <div style={{ position: "absolute", right: 48, bottom: 56, width: 256, height: 256, borderRadius: 32, background: "#fff", border: "2px solid #d4e0ce", display: "flex", flexDirection: "column", padding: 24, gap: 18 }}>
          <div style={{ display: "flex", fontSize: 23, fontWeight: 700 }}>COLLECTION</div>
          {[84, 60, 75, 45].map((width, index) => (
            <div key={index} style={{ display: "flex", width: "100%", height: 18, borderRadius: 9, background: "#e5eee0" }}>
              <div style={{ display: "flex", width: width + "%", height: 18, borderRadius: 9, background: ["#73a6a0", "#b6a565", "#7aa876", "#b49dbe"][index] }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", fontSize: 26, letterSpacing: 4, color: "#527064", marginBottom: 22 }}>YOUR ISLAND FIELD GUIDE</div>
        <div style={{ display: "flex", fontSize: 88, fontWeight: 800, letterSpacing: -3 }}>HEARTOPIA</div>
        <div style={{ display: "flex", fontSize: 60, fontWeight: 700, letterSpacing: -2 }}>Encyclopedia</div>
        <div style={{ display: "flex", fontSize: 30, color: "#527064", marginTop: 32 }}>Time · Weather · Collection progress</div>
        <div style={{ display: "flex", fontSize: 22, color: "#527064", marginTop: 48 }}>heart-town-encyclopedia.vercel.app</div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
