// Photo headers. PhotoHeader and StillPhoto put a live app screen onto the phone in the photo;
// CoverHeader is for the photos without a phone. Styles: app/styles/base.css.
import type { StaticImageData } from "next/image";
import type { CSSProperties, ReactNode } from "react";
import Depth from "../motion/Depth";
import about from "../photos/about.webp";
import aboutNarrow from "../photos/about-m.webp";
import eve from "../photos/eve.webp";
import eveNarrow from "../photos/eve-m.webp";
import hero from "../photos/hero.webp";
import heroEmpty from "../photos/hero-empty.webp";
import heroNarrow from "../photos/hero-m.webp";
import heroNarrowEmpty from "../photos/hero-m-empty.webp";
import how from "../photos/how.webp";
import howNarrow from "../photos/how-m.webp";
import pool from "../photos/pool.webp";
import poolNarrow from "../photos/pool-m.webp";
import signin from "../photos/signin.webp";
import start from "../photos/start.webp";
import startNarrow from "../photos/start-m.webp";
import { CORNERS } from "./corners";
import FitStage from "./FitStage";

const PHONE_PHOTOS = {
  hero: [hero, heroNarrow],
  eve: [eve, eveNarrow],
  start: [start, startNarrow],
  how: [how, howNarrow],
};

// Below this width the upright crop is shown.
const COVER_PHOTOS = {
  pool: { wide: pool, narrow: poolNarrow, below: 820 },
  about: { wide: about, narrow: aboutNarrow, below: 520 },
};

const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

type PictureProps = {
  wide: StaticImageData;
  narrow?: StaticImageData;
  below?: number;
  alt: string;
  priority?: boolean;
  lazy?: boolean;
  /** A second picture under the first one: loaded last and not announced. */
  spare?: boolean;
  className?: string;
};

function Picture({ wide, narrow, below = 820, alt, priority, lazy, spare, className }: PictureProps) {
  return (
    <picture className={className} aria-hidden={spare || undefined}>
      {narrow && (
        <source
          media={`(max-width: ${below}px)`}
          srcSet={narrow.src}
          width={narrow.width}
          height={narrow.height}
        />
      )}
      <img
        src={wide.src}
        width={wide.width}
        height={wide.height}
        alt={alt}
        fetchPriority={priority ? "high" : spare ? "low" : undefined}
        loading={lazy ? "lazy" : undefined}
        suppressHydrationWarning
      />
    </picture>
  );
}

type PhotoHeaderProps = {
  photo: keyof typeof PHONE_PHOTOS;
  /** The app screen on the phone: <AppScreen … /> from ./screens. */
  screen: ReactNode;
  alt: string;
  /** "hero" only: also loads the photo without the phone, for the phone to leave it. */
  empty?: boolean;
  /** "full": homepage header. "sub": inner page header. "bare": no header styles of its own. */
  size?: "full" | "sub" | "bare";
  as?: "section" | "div";
  id?: string;
  className?: string;
  children: ReactNode;
};

export function PhotoHeader({
  photo,
  screen,
  alt,
  empty,
  size,
  as: Tag = "section",
  id,
  className,
  children,
}: PhotoHeaderProps) {
  const [wide, narrow] = PHONE_PHOTOS[photo];
  // The evening photo closes the homepage: it is not a header and must not load first.
  const later = photo === "eve";
  const kind = size ?? (later ? "bare" : "full");
  return (
    <Tag
      id={id}
      className={classes("photo", kind !== "bare" && "hero", kind === "sub" && "sub", className)}
    >
      {/* --mir: on phones the wall continues above the photo as its own mirror image. */}
      <div
        className="stage"
        style={{ "--mir": `url(${narrow.src})` } as CSSProperties}
        suppressHydrationWarning
      >
        <Picture wide={wide} narrow={narrow} alt={alt} priority={!later} lazy={later} />
        {empty && photo === "hero" && (
          <Picture wide={heroEmpty} narrow={heroNarrowEmpty} alt="" spare className="empty" />
        )}
        {screen}
      </div>
      <div className="wrap" suppressHydrationWarning>
        <div className="txt">{children}</div>
      </div>
      <FitStage data={CORNERS[photo]} />
      {/* The homepage header has the phone's own way out (app/home/Steps.tsx). */}
      {photo !== "hero" && <Depth mode={later ? "arrive" : "leave"} />}
    </Tag>
  );
}

type CoverHeaderProps = {
  photo: keyof typeof COVER_PHOTOS;
  alt: string;
  className?: string;
  /** A second block under the text (the pool's reserves). */
  foot?: ReactNode;
  children: ReactNode;
};

export function CoverHeader({ photo, alt, className, foot, children }: CoverHeaderProps) {
  return (
    <section className={classes("photo", "hero", "sub", "cover", className)}>
      <Picture {...COVER_PHOTOS[photo]} alt={alt} priority className="bgp" />
      <div className="wrap">
        <div className="txt">{children}</div>
        {foot}
      </div>
      <Depth mode="leave" />
    </section>
  );
}

/** A rounded photo panel with the phone in it (the sign-in page). Also works client-side. */
export function StillPhoto({
  photo,
  screen,
  alt,
  className,
}: {
  photo: "signin";
  screen: ReactNode;
  alt: string;
  className?: string;
}) {
  return (
    <div data-still={photo} className={className}>
      <div className="stage" suppressHydrationWarning>
        <Picture wide={signin} alt={alt} priority />
        {screen}
      </div>
      <FitStage data={CORNERS[photo]} />
    </div>
  );
}
