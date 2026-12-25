"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { fitPhoto, type FitData } from "./fit";

const never = () => () => {};
// The server has no layout to measure, and warns about useLayoutEffect in older React versions.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Fits the photo in the parent element: at first paint, after navigation and on every resize. */
export default function FitStage({ data }: { data: FitData }) {
  const ref = useRef<HTMLSpanElement>(null);
  // True only in the server's HTML and while hydrating it. A script that React creates in the
  // browser would never run, so client-side navigation relies on the effect alone.
  const fromServer = useSyncExternalStore(never, () => false, () => true);

  useBrowserLayoutEffect(() => {
    const root = ref.current!.parentElement!;
    let live = true;
    const run = () => {
      if (live) fitPhoto(root, data);
    };
    const small = window.matchMedia("(max-width: 820px)");
    // The panel and the text change size without the window doing so (fonts, late content).
    const observer = new ResizeObserver(run);
    observer.observe(root);
    const txt = root.querySelector(".txt");
    if (txt) observer.observe(txt);
    run();
    window.addEventListener("resize", run);
    small.addEventListener("change", run);
    document.fonts.ready.then(run);
    return () => {
      live = false;
      observer.disconnect();
      window.removeEventListener("resize", run);
      small.removeEventListener("change", run);
    };
  }, [data]);

  const script =
    `(function(){var f=${fitPhoto.toString()},r=document.currentScript.parentElement,` +
    `d=${JSON.stringify(data)};f(r,d);document.fonts.ready.then(function(){f(r,d)})})()`;

  return (
    <>
      <span ref={ref} hidden />
      {fromServer && <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: script }} />}
    </>
  );
}
