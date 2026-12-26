"use client";

import { useRef } from "react";
import { ease, mix, progress } from "../../lib/motion";
import { useScroll } from "./useScroll";
import "./depth.css";

// How much slower than the page a header's photo leaves it, and how close the evening one starts.
const LAG = 0.18;
const NEAR = 1.1;

/**
 * Depth for the photo of the closest `.photo`. "leave": a header's photo trails behind while the
 * header scrolls away. "arrive": the photo steps back into place while its section comes in.
 * fit.ts owns the stage's box, so this only writes `translate` and `scale`.
 */
export default function Depth({ mode }: { mode: "leave" | "arrive" }) {
  const ref = useRef<HTMLSpanElement>(null);
  const parts = () => {
    const photo = ref.current!.closest<HTMLElement>(".photo");
    // A photo with a phone in it has a stage; a plain cover photo is just its picture.
    const picture = photo?.querySelector<HTMLElement>(":scope > .stage, :scope > .bgp > img");
    return photo && picture ? { photo, picture } : null;
  };

  useScroll(
    () => {
      const found = parts();
      if (!found) return;
      const { top, height } = found.photo.getBoundingClientRect();
      if (mode === "leave") {
        // Never more than what has already left the window, so no gap can show at the top.
        const gone = Math.min(height, Math.max(0, -top));
        found.picture.style.translate = `0 ${gone * LAG}px`;
        return;
      }
      // Settled when the section's top is 15 % down the window, or as far up as the page can go.
      const left = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      const settled = Math.max(window.innerHeight * 0.15, top - left);
      found.picture.style.scale = String(mix(NEAR, 1, ease(progress(top, window.innerHeight, settled))));
    },
    () => {
      const found = parts();
      if (found) found.picture.style.translate = found.picture.style.scale = "";
    },
  );

  return <span ref={ref} data-depth={mode} hidden />;
}
