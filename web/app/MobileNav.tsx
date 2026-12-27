"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function MobileNav({ menu, children }: { menu: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const button = useRef<HTMLElement>(null);

  useEffect(() => {
    const details = ref.current!;
    function onKeyDown(event: KeyboardEvent) {
      if (details.open && event.key === "Escape") {
        details.open = false;
        button.current?.focus();
      }
    }
    function onClick(event: MouseEvent) {
      if (details.open && event.target instanceof Node && !details.contains(event.target)) {
        details.open = false;
      }
    }
    function onFocus(event: FocusEvent) {
      if (details.open && event.target instanceof Node && !details.contains(event.target)) {
        details.open = false;
      }
    }
    document.addEventListener("focusin", onFocus);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return (
    <details
      ref={ref}
      className="nav-menu"
      onClick={(e) => {
        if (e.target instanceof Element && e.target.closest("a")) e.currentTarget.open = false;
      }}
    >
      <summary ref={button}>
        {menu}
        <span className="menu-lines" aria-hidden="true" />
      </summary>
      {children}
    </details>
  );
}
