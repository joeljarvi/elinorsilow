"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// A work page's Prev / Next, at the right (right-12). Desktop: their text's
// baseline on the bottom edge of the work's image (#work-image — measured,
// as the image loads and the window resizes); mobile: at the bottom left
// (Copy Link / Close at the bottom right).
export default function WorkPrevNext({
  prev,
  next,
}: {
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}) {
  // Desktop: px from the bottom of the screen to the image's bottom edge.
  const [bottom, setBottom] = useState<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  // A zero-size mark on the text's baseline (its top is the baseline).
  const baselineRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const img = document.getElementById("work-image");
    const measure = () => {
      const nav = navRef.current;
      const mark = baselineRef.current;
      if (!mq.matches || !img || !nav || !mark) return setBottom(null);
      // How far the baseline sits above the nav's bottom edge.
      const descent =
        nav.getBoundingClientRect().bottom - mark.getBoundingClientRect().top;
      setBottom(
        window.innerHeight - img.getBoundingClientRect().bottom - descent,
      );
    };
    measure();
    const ro = img ? new ResizeObserver(measure) : null;
    if (img) ro?.observe(img);
    img?.addEventListener("load", measure);
    window.addEventListener("resize", measure);
    mq.addEventListener("change", measure);
    return () => {
      ro?.disconnect();
      img?.removeEventListener("load", measure);
      window.removeEventListener("resize", measure);
      mq.removeEventListener("change", measure);
    };
  }, []);
  if (!prev && !next) return null;
  return (
    <nav
      ref={navRef}
      className="fixed left-12 bottom-12 lg:left-auto lg:right-12 z-80 flex justify-start items-baseline  gap-x-3 font-gensco px-0 text-[18px] leading-none text-neutral-800 cursor-default"
      style={bottom !== null ? { bottom } : undefined}
    >
      {/* The baseline mark sits inside the first link's text (inline, no
          width), so it adds no gap of its own. */}
      {prev && (
        <Link href={`/${prev.slug}`} aria-label={`Previous: ${prev.title}`}>
          <span
            ref={baselineRef}
            aria-hidden
            className="inline-block w-0 h-0"
          />
          Prev
        </Link>
      )}
      {prev && next && (
        <span aria-hidden className="text-neutral-300">
          /
        </span>
      )}
      {next && (
        <Link href={`/${next.slug}`} aria-label={`Next: ${next.title}`}>
          {!prev && (
            <span
              ref={baselineRef}
              aria-hidden
              className="inline-block w-0 h-0"
            />
          )}
          Next
        </Link>
      )}
    </nav>
  );
}
