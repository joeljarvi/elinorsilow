"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useWorks } from "@/context/WorksContext";
import { useExhibitions } from "@/context/ExhibitionsContext";

// The pages with a loader, and what it says.
const LABELS: Record<string, string> = {
  "/works": "Works",
  "/exhibitions": "Exhibitions",
};

// At least this long on screen, then a FADE_MS fade.
const MIN_MS = 700;
const FADE_MS = 500;

// A full-screen loader on the page background, "Elinor Silow : Works" (or
// Exhibitions / Info) centered: on the site's first load (until the page's
// data has arrived, at least MIN_MS), and when going between those three
// pages (MIN_MS). Not when coming back from a work's or an exhibition's
// page — that would hide the image zooming back into the feed.
export default function PageLoader() {
  const pathname = usePathname();
  const { allWorks } = useWorks();
  const { exhibitions } = useExhibitions();
  const label = LABELS[pathname];

  // "on" (covering), "fading", or "off".
  const [state, setState] = useState<"on" | "fading" | "off">(
    label ? "on" : "off",
  );
  const [text, setText] = useState(label ?? "");
  const shownAt = useRef(0);
  const prevPath = useRef<string | null>(null);

  // Navigation: show it when arriving from another of the loader's pages
  // (and on the first load).
  useEffect(() => {
    const from = prevPath.current;
    prevPath.current = pathname;
    if (!label) return setState("off");
    // From another of the index pages (Info included — it just has no
    // loader of its own), or the first load.
    if (from === null || from in LABELS || from === "/info") {
      setText(label);
      setState("on");
      shownAt.current = performance.now();
    }
  }, [pathname, label]);

  // The page's data in yet (works / exhibitions; info needs none).
  const ready =
    pathname === "/works"
      ? allWorks.length > 0
      : pathname === "/exhibitions"
        ? exhibitions.length > 0
        : true;

  // Once ready and shown MIN_MS: fade out, then off.
  useEffect(() => {
    if (state !== "on" || !ready) return;
    const wait = Math.max(0, MIN_MS - (performance.now() - shownAt.current));
    const t1 = setTimeout(() => setState("fading"), wait);
    const t2 = setTimeout(() => setState("off"), wait + FADE_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [state, ready]);

  if (state === "off") return null;
  return (
    <div
      aria-hidden
      className={`fixed inset-0 z-[95] flex flex-wrap content-center items-baseline justify-center gap-x-6 lg:gap-x-12 px-12 bg-background font-gensco text-[36px] lg:text-[28px] leading-tight text-neutral-800 transition-opacity ${state === "fading" ? "opacity-0 pointer-events-none" : "opacity-100"}`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      {/* "Elinor Silow", ":", the page — gap-6 between each (desktop gap-12). */}
      <span>Elinor Silow</span>
      <span>:</span>
      <span>{text}</span>
    </div>
  );
}
