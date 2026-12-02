"use client";

import { useEffect, useRef, useState } from "react";

// A custom cursor for the works / exhibitions stages (desktop, a mouse):
// the word "Scroll" in Gensco, 18px, following the pointer in place of the
// system cursor — italic while the page is scrolling. Over anything clickable (links, buttons, a work) it steps
// aside for the normal pointer.
const INTERACTIVE = "a, button, [role='link'], input, select, textarea";
const SETTLE_MS = 200;

export default function ScrollCursor() {
  const ref = useRef<HTMLDivElement>(null);
  // On: a desktop with a mouse. Shown: on, and not over something clickable.
  const [on, setOn] = useState(false);
  const [shown, setShown] = useState(false);
  // The page scrolling right now (until SETTLE_MS after the last scroll).
  const [scrolling, setScrolling] = useState(false);
  useEffect(() => {
    if (!on) return;
    let timer = 0;
    const onScroll = () => {
      setScrolling(true);
      clearTimeout(timer);
      timer = window.setTimeout(() => setScrolling(false), SETTLE_MS);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [on]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (pointer: fine)");
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    const move = (e: MouseEvent) => {
      const el = ref.current;
      if (el) el.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      const overInteractive = !!(e.target as Element | null)?.closest?.(
        INTERACTIVE,
      );
      setShown(!overInteractive);
      // Hide the system cursor only while the label is showing.
      root.classList.toggle("scroll-cursor", !overInteractive);
    };
    const leave = () => {
      setShown(false);
      root.classList.remove("scroll-cursor");
    };
    window.addEventListener("mousemove", move, { passive: true });
    document.addEventListener("mouseleave", leave);
    return () => {
      window.removeEventListener("mousemove", move);
      document.removeEventListener("mouseleave", leave);
      root.classList.remove("scroll-cursor");
    };
  }, [on]);

  if (!on) return null;
  return (
    <div
      ref={ref}
      aria-hidden
      // Its top-left at the pointer, centered on it.
      className={`fixed top-0 left-0 z-[100] pointer-events-none select-none font-gensco text-[18px] leading-tight text-neutral-800 ${shown ? "opacity-100" : "opacity-0"}`}
      style={{ willChange: "transform" }}
    >
      <span
        className={`block -translate-x-1/2 -translate-y-1/2 ${scrolling ? "italic" : ""}`}
      >
        Scroll
      </span>
    </div>
  );
}
