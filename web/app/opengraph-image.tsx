// Link-preview image for every page (WhatsApp, X, Slack, ...): the wordmark, the slogan
// and the product's sum, in the brand colours. Built once at build time.
import { ImageResponse } from "next/og";

export const alt = "CashDiff: fiyat düşerse, farkı cebine.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NAVY = "#0b1f3a";
const YELLOW = "#f5c518";
const MUTED = "#a9b6c8";

const SLOGAN = "Fiyat düşerse, farkı cebine.";
const SUB = "Price dropped? Get the diff. Test USDC on Solana devnet.";
// Outfit has no ₺ glyph and the image renderer has no fallback font, so amounts use "TL".
const ROWS: [string, string][] = [
  ["Ödenen tutar", "1.299,00 TL"],
  ["Onaylanan fiyat", "−1.149,00 TL"],
];
const TOTAL: [string, string] = ["Fark", "150,00 TL"];

/** Outfit Bold, only the glyphs this image uses. Falls back to the default font offline. */
async function outfit(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=Outfit:wght@700&text=${encodeURIComponent(text)}`,
      )
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function Image() {
  const text = ["cashdıff", SLOGAN, SUB, ...ROWS.flat(), ...TOTAL].join("");
  const font = await outfit(text);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0 80px",
          background: NAVY,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          color: "white",
          fontFamily: "Outfit",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          {/* Wordmark: the ı's dot is a yellow triangle that has dropped */}
          <div style={{ display: "flex", alignItems: "flex-end", fontSize: 128, letterSpacing: -4, lineHeight: 1 }}>
            <span>cashd</span>
            <span style={{ display: "flex", position: "relative" }}>
              ı
              <svg
                width="22"
                height="17"
                viewBox="0 0 22 17"
                style={{ position: "absolute", left: 6, top: 14 }}
              >
                <polygon points="0,0 22,0 11,17" fill={YELLOW} />
              </svg>
            </span>
            <span>ff</span>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 36,
              fontSize: 50,
              paddingBottom: 6,
              borderBottom: `7px solid ${YELLOW}`,
            }}
          >
            {SLOGAN}
          </div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 28, color: MUTED }}>{SUB}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", width: 400, fontSize: 28 }}>
          {ROWS.map(([label, value]) => (
            <div
              key={label}
              style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", color: MUTED }}
            >
              <span>{label}</span>
              <span style={{ color: "white" }}>{value}</span>
            </div>
          ))}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              marginTop: 8,
              paddingTop: 16,
              borderTop: "4px solid white",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", paddingBottom: 10 }}>
              {TOTAL[0]}
              <svg width="16" height="12" viewBox="0 0 16 12" style={{ marginLeft: 10 }}>
                <polygon points="0,0 16,0 8,12" fill={YELLOW} />
              </svg>
            </span>
            <span style={{ fontSize: 60, color: YELLOW, letterSpacing: -2 }}>{TOTAL[1]}</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "Outfit", data: font, weight: 700, style: "normal" }] : [],
    },
  );
}
