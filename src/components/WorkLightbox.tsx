"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

// The view-transition name the page image and the lightbox image share.
const LIGHTBOX_VT = "es-work-lightbox";

// A work's image on its page; clicking it opens it full screen on the page
// background — as big as the screen allows, 24px (p-6) from every edge.
// Opening / closing morphs the image between its place and the full screen
// (View Transitions); a click anywhere, or Esc, closes it.
export default function WorkLightbox({
  src,
  alt,
  id,
  className = "",
}: {
  src: string;
  alt: string;
  // The page image's id (e.g. for measuring where it sits).
  id?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const pageImg = useRef<HTMLImageElement>(null);

  const openIt = () => {
    const el = pageImg.current;
    if (!document.startViewTransition || !el) return setOpen(true);
    el.style.viewTransitionName = LIGHTBOX_VT;
    document.startViewTransition(() => {
      flushSync(() => setOpen(true));
      el.style.viewTransitionName = "";
    });
  };
  const close = () => {
    const el = pageImg.current;
    if (!document.startViewTransition || !el) return setOpen(false);
    const t = document.startViewTransition(() => {
      flushSync(() => setOpen(false));
      el.style.viewTransitionName = LIGHTBOX_VT;
    });
    t.finished.finally(() => {
      el.style.viewTransitionName = "";
    });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={pageImg}
        id={id}
        src={src}
        alt={alt}
        onClick={openIt}
        className={`cursor-zoom-in ${className}`}
      />
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          // Not up to the page (a click outside the image there closes the
          // page).
          onClick={(e) => {
            e.stopPropagation();
            close();
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center p-12 bg-background cursor-zoom-out"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            style={{ viewTransitionName: LIGHTBOX_VT }}
            // As big as the screen allows (p-6), the box exactly the
            // picture — so the open / close morph just grows / shrinks it.
            className="block w-auto h-auto max-w-full max-h-full"
          />
        </div>
      )}
    </>
  );
}
