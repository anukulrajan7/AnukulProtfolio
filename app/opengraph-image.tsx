import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Anukul Raj, Product Engineer 2, Hyderabad";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/* Same values as --paper, --ink, --c-sun and --c-accent in globals.css; the image renderer cannot read CSS variables. */
const og = { paper: "#ffffff", ink: "#121217", sun: "#ffc83d", accent: "#2e3bf0" };

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: og.paper,
          color: og.ink,
          fontFamily: "Helvetica, Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28, fontWeight: 700 }}>
          <span>anukul.</span>
          <span style={{ background: og.sun, padding: "8px 18px", borderRadius: 999, fontSize: 22 }}>
            Product Engineer 2 at Wokay
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, lineHeight: 1.02, letterSpacing: -3, fontWeight: 800, maxWidth: 1000 }}>
            Product engineer in Hyderabad. Tasks, chat and live location at Wokay.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 24, fontWeight: 700 }}>
          <span>Anukul Raj</span>
          <span style={{ marginLeft: "auto", color: og.accent }}>anukulraj.com</span>
        </div>
      </div>
    ),
    size
  );
}
