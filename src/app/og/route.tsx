import { ImageResponse } from "next/og";
import { getSettings } from "@/lib/settings";

/**
 * 1200×630 share image: /og?title=…&subtitle=…
 * Used for pages without a cover image, so links shared on WhatsApp, LinkedIn or X always show a card.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const settings = await getSettings();
  const title = (searchParams.get("title") || settings.siteName).slice(0, 120);
  const subtitle = (searchParams.get("subtitle") || settings.tagline || "").slice(0, 160);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#f6f1e8", color: "#1d1a16", fontFamily: "serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 30, letterSpacing: 4, textTransform: "uppercase", color: "#8a6a43" }}>
          <div style={{ width: 48, height: 2, background: "#8a6a43" }} />
          {settings.siteName}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: title.length > 60 ? 60 : 76, lineHeight: 1.08, fontWeight: 700, maxWidth: 1000 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 30, lineHeight: 1.4, color: "#5b5248", maxWidth: 950 }}>{subtitle}</div>}
        </div>
        <div style={{ display: "flex", height: 8, width: 160, background: "#8a6a43", borderRadius: 4 }} />
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" } },
  );
}
