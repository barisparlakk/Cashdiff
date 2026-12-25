"use client";

import { useEffect, useRef, useState } from "react";

/** Contents of a legal page: a sticky list on wide screens, a disclosure on phones. */
export default function LegalToc({ label, items }: { label: string; items: { id: string; title: string }[] }) {
  const nav = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const [current, setCurrent] = useState(0);

  // The current section is the last one whose top has passed the upper 30% of the window;
  // at the very end of the page it is the last one.
  useEffect(() => {
    const set = () => {
      let now = 0;
      items.forEach((item, i) => {
        const top = document.getElementById(item.id)?.getBoundingClientRect().top;
        if (top !== undefined && top < window.innerHeight * 0.3) now = i;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) now = items.length - 1;
      setCurrent(now);
    };
    set();
    window.addEventListener("scroll", set, { passive: true });
    window.addEventListener("resize", set);
    return () => {
      window.removeEventListener("scroll", set);
      window.removeEventListener("resize", set);
    };
  }, [items]);

  // Keep the current entry visible inside the list when the list itself scrolls.
  useEffect(() => {
    const list = nav.current!;
    const a = list.querySelector("[aria-current]")?.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    if (!a) return;
    if (a.top < b.top) list.scrollTop -= b.top - a.top;
    else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
  }, [current]);

  const list = (mark: boolean) => (
    <ol>
      {items.map((item, i) => (
        <li key={item.id}>
          <a href={`#${item.id}`} aria-current={mark && i === current ? "true" : undefined}>
            {item.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <nav ref={nav} className="lg-toc" aria-label={label}>
        {list(true)}
      </nav>
      <details
        ref={menu}
        className="lg-toc-m"
        onClick={(e) => {
          if (e.target instanceof Element && e.target.closest("a")) menu.current!.open = false;
        }}
      >
        <summary>{label}</summary>
        {list(false)}
      </details>
    </>
  );
}
