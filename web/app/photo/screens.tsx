// The four 360×792 app screens: refund ("hero"), protect a purchase ("track"), a protected
// purchase ("watch") and the list ("list"). Pictures of the app, so hidden from screen readers.
import type { CSSProperties, ReactNode } from "react";
import { formatUsdc } from "../../lib/money";
import { exampleReceipt } from "../home-config";
import type { Lang } from "../i18n-copy";
import product from "../photos/product.webp";
import thumb from "../photos/thumb.webp";
import Wordmark from "../Wordmark";
import { screenCopy } from "./screen-copy";

export type ScreenName = "hero" | "track" | "watch" | "list";

type Values = ReturnType<typeof values>;

// eager: for pictures that wait out of sight but must be there when they slide in.
function values(lang: Lang, eager?: boolean) {
  const receipt = exampleReceipt(lang);
  return {
    lang,
    eager,
    t: screenCopy[lang],
    paid: receipt.paid,
    low: receipt.qualifying,
    diff: receipt.diff,
    usdc: formatUsdc(receipt.payout, lang),
  };
}

const StatusBar = () => (
  <div className="bar">
    <span>9:41</span>
    <svg viewBox="0 0 46 12" fill="currentColor">
      <rect x="0" y="7" width="3" height="5" rx="1" />
      <rect x="4.5" y="4.5" width="3" height="7.5" rx="1" />
      <rect x="9" y="2" width="3" height="10" rx="1" />
      <rect x="21.5" y=".5" width="21" height="11" rx="3.2" fill="none" stroke="currentColor" />
      <rect x="23.3" y="2.3" width="14" height="7.4" rx="1.7" />
      <rect x="44" y="4" width="1.8" height="4" rx=".9" />
    </svg>
  </div>
);

const Brand = () => (
  <div className="hd">
    <Wordmark />
  </div>
);

// Turkish amounts are longer, so the big figure is a little smaller there.
const bigSize = (lang: Lang, tr: number, en: number): CSSProperties => ({
  fontSize: lang === "tr" ? tr : en,
});

function Refund({ lang, t, paid, low, diff, usdc }: Values) {
  return (
    <>
      <Brand />
      <div style={{ marginTop: 44 }}>
        <p style={{ fontSize: 17, fontWeight: 500 }}>{t.refundTitle}</p>
        <p className="mut" style={{ marginTop: 24, fontSize: 16 }}>{t.head}</p>
        <p className="big" style={{ margin: "4px 0 14px -3px", ...bigSize(lang, 66, 80) }}>{diff}</p>
        <p className="mut" style={{ fontSize: 15.5 }}>{t.sub}</p>
      </div>
      <dl style={{ marginTop: 26 }}>
        <div>
          <dt>{t.paidLabel}</dt>
          <dd>{paid}</dd>
        </div>
        <div>
          <dt>{t.lowLabel}</dt>
          <dd>{low}</dd>
        </div>
        <div className="dif">
          <dt>{t.difference}</dt>
          <dd>≈ {usdc}</dd>
        </div>
      </dl>
      <div style={{ marginTop: "auto", display: "grid", gap: 9 }}>
        <span className="b">{t.explorer}</span>
        <span className="b alt">{t.done}</span>
      </div>
    </>
  );
}

const loading = (eager?: boolean) =>
  eager ? ({ fetchPriority: "low" } as const) : ({ loading: "lazy" } as const);

function Track({ t, paid, eager }: Values) {
  return (
    <>
      <div className="hd">{t.track}</div>
      <div className="prod" style={{ margin: "24px 0 22px" }}>
        <img src={thumb.src} alt="" width={76} height={76} {...loading(eager)} style={{ width: 76, height: 76 }} />
        <div>
          <b style={{ fontSize: 17 }}>{t.product}</b>
          <span className="mut">{t.store}</span>
        </div>
      </div>
      <p className="mut" style={{ marginBottom: 10 }}>{t.prefilled}</p>
      <div style={{ display: "grid", gap: 10 }}>
        <div className="fld">
          <span className="mut">{t.youPaid}</span>
          <b>{paid}</b>
        </div>
        <div className="fld">
          <span className="mut">{t.order}</span>
          <b>CD-1042</b>
        </div>
      </div>
      <p style={{ fontWeight: 600, margin: "22px 0 10px" }}>{t.when}</p>
      <div className="chips">
        <span className="on">{t.days[0]}</span>
        <span>{t.days[1]}</span>
      </div>
      <div style={{ marginTop: "auto" }}>
        <p style={{ fontWeight: 500, marginBottom: 4 }}>{t.window}</p>
        <p className="mut" style={{ marginBottom: 16, fontSize: 13.5 }}>{t.net}</p>
        <span className="b">{t.protect}</span>
      </div>
    </>
  );
}

function Watch({ t, paid, low, eager }: Values) {
  return (
    <>
      <div className="hd">{t.product}</div>
      <img
        src={product.src}
        alt=""
        {...loading(eager)}
        style={{
          width: "calc(100% + 48px)",
          height: 236,
          objectFit: "cover",
          objectPosition: "50% 14%",
          margin: "14px -24px 0",
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", margin: "18px 0 6px" }}>
        <span className="stat">{t.protected}</span>
        <span className="mut">{t.left}</span>
      </div>
      {/* 14 of the 30 days are gone. */}
      <div style={{ height: 5, borderRadius: 9, background: "#e6e9ed" }}>
        <div style={{ width: "46.7%", height: "100%", borderRadius: 9, background: "var(--ink)" }} />
      </div>
      <dl style={{ marginTop: 18 }}>
        <div style={{ border: 0 }}>
          <dt>{t.youPaid}</dt>
          <dd>{paid}</dd>
        </div>
        <div>
          <dt>{t.today}</dt>
          <dd>{low}</dd>
        </div>
      </dl>
      <svg viewBox="0 0 312 118" style={{ marginTop: 12, overflow: "visible" }}>
        <path d="M150 26H171V88H150Z" fill="#fbe9b7" />
        <path d="M0 26H312" stroke="#aeb8c4" strokeDasharray="3 5" />
        <path
          d="M0 26H62V52H68V26H150V88H171"
          fill="none"
          stroke="#0f1b2d"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="171" cy="88" r="5.5" fill="#0f1b2d" />
      </svg>
      <p className="mut" style={{ marginTop: "auto" }}>{t.next}</p>
    </>
  );
}

function List({ lang, t, diff, usdc }: Values) {
  const rows = [
    { name: t.product, status: t.refundPaid, paid: true, note: `≈ ${usdc}` },
    { name: t.mouse, status: t.protected, paid: false, note: t.mouseLeft },
    { name: t.watch, status: t.protected, paid: false, note: t.watchLeft },
  ];
  return (
    <>
      <Brand />
      <p className="mut" style={{ marginTop: 34, fontSize: 16 }}>{t.saved}</p>
      <p className="big" style={{ margin: "4px 0 10px -3px", ...bigSize(lang, 62, 74) }}>{diff}</p>
      <p className="mut">{t.sum(usdc)}</p>
      <p style={{ fontWeight: 600, fontSize: 17, margin: "40px 0 12px" }}>{t.list}</p>
      {rows.map((row) => (
        <div className="row" key={row.name}>
          <span>
            <b>{row.name}</b>
            <span className={row.paid ? "stat pd" : "stat"} style={{ fontWeight: 500, marginTop: 3 }}>
              {row.status}
            </span>
          </span>
          <span className="mut">{row.note}</span>
        </div>
      ))}
      <div className="tabs">
        <b>{t.tabs[0]}</b>
        <span>{t.tabs[1]}</span>
        <span>{t.tabs[2]}</span>
      </div>
    </>
  );
}

const SCREENS = { hero: Refund, track: Track, watch: Watch, list: List };

/** One app screen. `live` widens the Dynamic Island to announce the refund. */
export function AppScreen({
  screen,
  lang,
  live,
  className,
}: {
  screen: ScreenName;
  lang: Lang;
  live?: boolean;
  className?: string;
}) {
  const Body = SCREENS[screen];
  const v = values(lang);
  return (
    <div
      className={["scr", live && "live", className].filter(Boolean).join(" ")}
      aria-hidden="true"
      suppressHydrationWarning
    >
      <div className="in">
        <StatusBar />
        <Body {...v} />
      </div>
      <div className="isl">
        <i />
        <b>{live ? `+${v.diff}` : ""}</b>
      </div>
    </div>
  );
}

const STRIP: ScreenName[] = ["hero", "track", "watch", "hero"];

/**
 * The app as one screen that scrolls: the status bar and the island stay, four pages move under
 * them. `--at` (0 to 3) on the phone says where, the class `wide` opens the island
 * (app/home/Steps.tsx sets both).
 */
export function PhoneStrip({ lang }: { lang: Lang }) {
  const v = values(lang, true);
  return (
    <div className="scr reel" aria-hidden="true" suppressHydrationWarning>
      <div className="strip">
        {STRIP.map((screen, i) => {
          const Body = SCREENS[screen];
          return (
            <div className="in" key={i}>
              <Body {...v} />
            </div>
          );
        })}
      </div>
      <div className="top">
        <StatusBar />
      </div>
      <div className="isl">
        <i />
        <b>{`+${v.diff}`}</b>
      </div>
    </div>
  );
}

/** The phone itself, for screens shown outside a photo. 384×816 at scale 1. */
export function PhoneFrame({
  scale,
  className,
  children,
}: {
  scale?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={className ? `dev ${className}` : "dev"}
      style={scale ? ({ "--z": scale } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
