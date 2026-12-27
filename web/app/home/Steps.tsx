"use client";

import { useEffect, useRef, useState } from "react";
import {
  ease,
  flightQuad,
  growQuad,
  islandWide,
  openStep,
  phoneScale,
  progress,
  quadMatrix,
  rectQuad,
  restOf,
  stripAt,
  type Quad,
} from "../../lib/motion";
import type { Lang } from "../i18n-copy";
import { useScroll } from "../motion/useScroll";
import { CORNERS } from "../photo/corners";
import { AppScreen, PhoneFrame, PhoneStrip, type ScreenName } from "../photo/screens";

// One app screen per step: share the purchase, watch the price, get the refund.
const SCREENS: ScreenName[] = ["track", "watch", "hero"];
// As app/photo/fit.ts and the stylesheets have it.
const SMALL = "(max-width: 820px)";

/** The photo the phone leaves: the stage of the homepage header. */
function heroParts() {
  const stage = document.querySelector<HTMLElement>("main > .hero > .stage");
  return {
    stage,
    screen: stage?.querySelector<HTMLElement>(".scr"),
    empty: stage?.querySelector<HTMLElement>(".empty"),
    emptyImg: stage?.querySelector<HTMLImageElement>(".empty img"),
  };
}

/** Scrolls the app on the panel's phone to page `at` (0 to 3). */
function show(phone: HTMLElement, at: number) {
  phone.style.setProperty("--at", String(at));
  phone.firstElementChild!.classList.toggle("wide", islandWide(at));
}

/**
 * Desktop: choosing a step opens its text and moves the app. Phones: all three stacked. With
 * motion the section pins, the scroll opens the steps and the phone flies in from the hero photo.
 */
export default function Steps({
  lang,
  title,
  steps,
}: {
  lang: Lang;
  title: string;
  steps: { title: string; body: string }[];
}) {
  const [on, setOn] = useState(0);
  // The static HTML has ordinary headings and readable instructions even without script.
  const [stacked, setStacked] = useState<boolean | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const pan = useRef<HTMLDivElement>(null);
  const lay = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const phone = () => slot.current!.firstElementChild as HTMLElement;

  /** The phone upright in its panel and cut off by it. */
  function land() {
    const dev = phone();
    dev.style.transform = "";
    dev.style.removeProperty("--cast");
    lay.current!.style.clipPath = "";
    list.current!.style.removeProperty("--seen");
  }

  function draw() {
    const small = window.matchMedia(SMALL).matches;
    // The only write that resizes anything (the phone, inside its panel), and only on a change.
    const z = phoneScale(pan.current!.offsetHeight, small).toFixed(4);
    if (view.current!.style.getPropertyValue("--z") !== z) view.current!.style.setProperty("--z", z);

    const hero = heroParts();
    const box = track.current!.getBoundingClientRect();
    const pin = box.height - frame.current!.offsetHeight;
    // To where the section pins (a pixel early, so that /#how is landed), then through the pin.
    const s = progress(window.scrollY, 0, window.scrollY + box.top - 1);
    const p = progress(-box.top, 0, pin);
    const stage = hero.stage?.getBoundingClientRect();
    // No empty photo, no flight: there are never two phones.
    const ready = !!(stage?.width && hero.emptyImg?.complete && hero.emptyImg.naturalWidth);
    const at = slot.current!.getBoundingClientRect();
    const listTop = list.current!.getBoundingClientRect().top;

    const dev = phone();
    show(dev, stripAt(ready ? s : 1, p));
    const step = openStep(p);
    if (step !== on) setOn(step);

    if (hero.empty) hero.empty.style.opacity = ready ? String(progress(s, 0, 0.1)) : "";
    if (hero.screen) hero.screen.style.opacity = ready && s > 0 ? "0" : "";
    dev.style.visibility = ready && s === 0 ? "hidden" : "";
    if (!ready || s === 1) return land();

    // Both ends are measured in the same frame, so window and page coordinates give the same path.
    const corners = CORNERS.hero[small ? "narrow" : "wide"].quad.map(([x, y]) => [
      stage.left + x * stage.width,
      stage.top + y * stage.height,
    ]) as Quad;
    const quad = flightQuad(
      s,
      growQuad(corners, 360, 792, 12),
      rectQuad(at.left, at.top, at.width, at.height),
    );
    const inSlot = quad.map(([x, y]) => [x - at.left, y - at.top]) as Quad;
    dev.style.transform = `matrix3d(${quadMatrix(inSlot, at.width, at.height).join(",")})`;
    dev.style.setProperty("--cast", String(ease(progress(s, 0.1, 1))));
    // Open upwards and sideways; the panel's bottom edge still cuts the phone.
    lay.current!.style.clipPath = "inset(-9999px -9999px 0)";
    // On phones the flight crosses the steps' text, which shows as far as the phone has cleared it.
    if (small) list.current!.style.setProperty("--seen", `${Math.round(Math.min(quad[0][1], quad[1][1]) - listTop)}px`);
    else list.current!.style.removeProperty("--seen");
  }

  function still() {
    const hero = heroParts();
    view.current!.style.removeProperty("--z");
    phone().style.visibility = "";
    land();
    if (hero.empty) hero.empty.style.opacity = "";
    if (hero.screen) hero.screen.style.opacity = "";
  }

  const motion = useScroll(draw, still);

  // Without motion a choice moves the app; with it the scroll does (draw).
  useEffect(() => {
    if (!motion) show(phone(), on + 1);
  }, [motion, on]);

  // The empty photo can arrive, and the fonts can move the photo, without a scroll.
  const latest = useRef(draw);
  useEffect(() => {
    latest.current = draw;
  });
  useEffect(() => {
    if (!motion) return;
    let live = true;
    const again = () => {
      if (live) latest.current();
    };
    const img = heroParts().emptyImg;
    img?.addEventListener("load", again);
    document.fonts.ready.then(again);
    return () => {
      live = false;
      img?.removeEventListener("load", again);
    };
  }, [motion]);

  useEffect(() => {
    const small = window.matchMedia(SMALL);
    const update = () => setStacked(small.matches);
    update();
    small.addEventListener("change", update);
    return () => small.removeEventListener("change", update);
  }, []);

  /** Scrolls to where step i rests: with motion the scroll alone says which step is open. */
  function go(i: number, behavior: ScrollBehavior = "smooth") {
    const box = track.current!.getBoundingClientRect();
    const pin = box.height - frame.current!.offsetHeight;
    window.scrollTo({ top: window.scrollY + box.top + restOf(i, steps.length) * pin, behavior });
  }

  /** Tab should immediately reveal the focused control, even mid-flight. */
  function reach(i: number, button: HTMLButtonElement) {
    if (!motion || !button.matches(":focus-visible")) return;
    const box = track.current!.getBoundingClientRect();
    const pinned = box.top <= 1 && box.bottom >= frame.current!.offsetHeight - 1;
    if (!pinned) go(i, "instant");
  }

  return (
    <div className="hm-track" ref={track}>
      <div className="hm-frame" ref={frame}>
        <div className="wrap g hm-how-grid">
          <div className="hm-how-text">
            <h2>{title}</h2>
            {stacked && motion && (
              <div className="hm-step-picks" role="group" aria-label={title}>
                {steps.map((step, i) => (
                  <button type="button" key={step.title} aria-pressed={i === on}
                    aria-controls={`hm-step-${i}`} aria-label={`${i + 1}. ${step.title}`}
                    onClick={() => go(i)} onFocus={(e) => reach(i, e.currentTarget)}>
                    {String(i + 1).padStart(2, "0")}
                  </button>
                ))}
              </div>
            )}
            <ol ref={list}>
              {steps.map((step, i) => (
                <li key={step.title} className={i === on ? "hm-on" : undefined}
                  aria-hidden={stacked && motion && i !== on ? true : undefined}>
                  <h3>
                    {stacked !== false ? step.title : (
                      <button
                        type="button"
                        aria-expanded={i === on}
                        aria-controls={`hm-step-${i}`}
                        onClick={() => (motion ? go(i) : setOn(i))}
                        onFocus={(e) => reach(i, e.currentTarget)}
                      >
                        <span className="hm-step-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                        {step.title}
                      </button>
                    )}
                  </h3>
                  <div className="hm-body" id={`hm-step-${i}`}>
                    <div>
                      <p>{step.body}</p>
                      <div className="hm-shot">
                        <PhoneFrame>
                          <AppScreen screen={SCREENS[i]} lang={lang} />
                        </PhoneFrame>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          {/* The wall, and over it the phone on its own layer, so that it can leave the panel. */}
          <div className="hm-view" ref={view}>
            <div className="hm-pan" ref={pan} />
            <div className="hm-lay" ref={lay}>
              <div className="hm-slot" ref={slot}>
                <PhoneFrame>
                  <PhoneStrip lang={lang} />
                </PhoneFrame>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
