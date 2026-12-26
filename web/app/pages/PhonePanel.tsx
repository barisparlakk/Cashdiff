"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { mix, progress } from "../../lib/motion";
import { useScroll } from "../motion/useScroll";
import wall from "../photos/wall.webp";

// How far the phone slides up inside its panel, either side of where it is when centred.
const SLIDE = 28;

// Each phone is cropped from measured positions, so the cut falls between two parts of the screen
// in both languages: "track" ends below the price fields, "watch" starts above the price rows and
// "hero" starts below the app name.
export default function PhonePanel({ crop, children }: { crop: "track" | "watch" | "hero"; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = ref.current!;
    const place = () => {
      const phone = panel.querySelector<HTMLElement>(".dev");
      const screen = phone?.querySelector<HTMLElement>(".scr");
      if (!phone || !screen) return;
      const z = phone.offsetWidth / 384;
      const origin = screen.getBoundingClientRect().top;
      const edge = (selector: string, side: "top" | "bottom") =>
        (screen.querySelector(selector)!.getBoundingClientRect()[side] - origin) / z;
      const at = (y: number) => (12 + y) * z;
      const top =
        crop === "track"
          ? panel.clientHeight - at(edge(".fld + .fld", "bottom") + 11)
          : crop === "watch"
            ? -at(edge("dl", "top") - 7)
            : -at(edge(".hd", "bottom") + 14);
      phone.style.top = Math.round(top) + "px";
    };
    const observer = new ResizeObserver(place);
    observer.observe(panel);
    document.fonts.ready.then(place);
    return () => observer.disconnect();
  }, [crop]);

  // With scroll motion the phone slides while its panel crosses the window. place() measures
  // differences inside the screen, so the slide doesn't disturb the crop.
  const slide = (y: string) => {
    const phone = ref.current!.querySelector<HTMLElement>(".dev");
    if (phone) phone.style.translate = y;
  };
  useScroll(
    () => {
      const { top, height } = ref.current!.getBoundingClientRect();
      slide(`0 ${mix(SLIDE, -SLIDE, progress(top, window.innerHeight, -height))}px`);
    },
    () => slide(""),
  );

  return (
    <div ref={ref} className="hw-pan" aria-hidden="true" style={{ backgroundImage: `url(${wall.src})` }}>
      {children}
    </div>
  );
}
