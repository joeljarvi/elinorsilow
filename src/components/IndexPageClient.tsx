"use client";

import { useState, useEffect, useRef, ViewTransition } from "react";
import { vtName } from "@/lib/viewTransition";
import { useWorks } from "@/context/WorksContext";
import { useExhibitions } from "@/context/ExhibitionsContext";
import { useIndex } from "@/context/IndexContext";
import { Work, Exhibition } from "../../lib/sanity";
import LenisScroll from "@/components/LenisScroll";
import { useLenis } from "lenis/react";
import IndexNav from "@/components/IndexNav";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { workSize } from "@/lib/workSize";
import { useUI } from "@/context/UIContext";
import InfoBlock from "@/components/InfoBlock";
import ScrollCursor from "@/components/ScrollCursor";

// An exhibition's image URLs, in order.
function exhibitionImageUrls(ex: Exhibition): string[] {
  return ex.images.map((img) => img.url);
}

// One entry in a feed (see Feed): a work or an exhibition.
type FeedItem = {
  id: string;
  title: string;
  // "year, materials, dimensions" (works) / "year, venue, city, type"
  // (exhibitions).
  metadata: string;
  // The metadata in the desktop row's order (works): materials, then
  // "dimensions, year".
  metaLines?: string[];
  href: string;
  images: string[];
};

function workFeedItem(w: Work): FeedItem {
  return {
    id: w.id,
    title: w.title.rendered,
    metadata: [w.acf.year, w.acf.materials, w.acf.dimensions]
      .filter(Boolean)
      .join(", "),
    metaLines: [
      w.acf.materials,
      [w.acf.dimensions, w.acf.year].filter(Boolean).join(", "),
    ].filter(Boolean),
    href: `/${w.slug}`,
    images: w.image_url ? [w.image_url] : [],
  };
}

function exhibitionFeedItem(ex: Exhibition): FeedItem {
  return {
    id: ex.id,
    title: ex.title.rendered,
    metadata: [
      ex.acf.year,
      ex.acf.location,
      ex.acf.city,
      ex.acf.exhibition_type && `${ex.acf.exhibition_type} Exhibition`,
    ]
      .filter(Boolean)
      .join(", "),
    // On the stage: "venue, city", then "year, type".
    metaLines: [
      [ex.acf.location, ex.acf.city].filter(Boolean).join(", "),
      [
        ex.acf.year,
        ex.acf.exhibition_type && `${ex.acf.exhibition_type} Exhibition`,
      ]
        .filter(Boolean)
        .join(", "),
    ].filter(Boolean),
    href: `/exhibitions/${ex.slug}`,
    // The cover (the stage shows the first image only).
    images: exhibitionImageUrls(ex).slice(0, 1),
  };
}

// The List view's titles (works and exhibitions alike): stacked, centered,
// Gensco 36px, normal case (as the mobile menu); each a link (TITLE_LINK).
const TITLE_LIST =
  "flex min-h-dvh flex-col items-start justify-start gap-y-0 p-12 max-lg:pb-[calc(var(--nav-h,6rem)+3rem)] font-gensco text-[24px] leading-[1.3] lg:text-[28px] lg:leading-tight normal-case text-left text-neutral-800 ";
const TITLE_LINK = "hover:text-neutral-400 transition-colors";

// How far to scroll (a fraction of the screen's height) to swap in the next
// work on the stage.
const STAGE_STEP = 0.5;

// The stage's scroll mechanics, shared by the stage and the index grid:
// the page is empty scroll space, STAGE_STEP of a screen per item; `shown`
// is the current item (1-based) from the scroll position. On mount it
// jumps to `startAt` (0-based); `onChange` hears every change (0-based).
function useStageScroll(
  count: number,
  startAt: number,
  onChange?: (i: number) => void,
) {
  const [shown, setShown] = useState(1);
  const lenis = useLenis();
  // Scroll to where item i (0-based) comes in.
  const jumpTo = (i: number) => {
    const top = i * window.innerHeight * STAGE_STEP;
    if (lenis) lenis.scrollTo(top, { immediate: true });
    else window.scrollTo({ top });
  };
  // Start on `startAt` (once the items are in).
  useEffect(() => {
    if (count > startAt) jumpTo(startAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count > startAt]);
  useEffect(() => {
    let frame = 0;
    const update = () =>
      setShown(
        Math.max(
          1,
          Math.min(
            count,
            Math.floor(window.scrollY / (window.innerHeight * STAGE_STEP)) + 1,
          ),
        ),
      );
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [count]);
  useEffect(() => {
    onChange?.(shown - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);
  return { shown, jumpTo };
}

// The empty scroll space for useStageScroll: STAGE_STEP of a screen per
// item (plus a screen, so the last one can be reached).
function StageScrollSpace({ count }: { count: number }) {
  return (
    <div
      aria-hidden
      style={{ height: `${(count - 1) * STAGE_STEP * 100 + 100}dvh` }}
    />
  );
}

// Works (and exhibitions) as a stage: the works don't scroll. The page is
// empty scroll space, STAGE_STEP of a screen per work; scrolling that far
// swaps in the next work, at the same spot — fixed at the top left. Its
// title and details are fixed at the bottom left. Clicking a work opens its
// page (it zooms in).
function WorksStage({
  items,
  total,
  hidden,
  startAt = 0,
  onChange,
}: {
  // Open on this work (0-based) — the one current in the index grid.
  startAt?: number;
  // Hears the current work (0-based) as it changes.
  onChange?: (i: number) => void;
  items: FeedItem[];
  // How many works there are in all (items may be only the first ones).
  total: number;
  hidden: boolean;
}) {
  const router = useRouter();
  const { shown } = useStageScroll(items.length, startAt, onChange);
  // The fixed info block's height (its p-12 padding included), as
  // --stage-info-h. The work is always as tall as the space above the
  // block's text allows, from 48px below the top down to 48px (gap-12)
  // above the text: 100dvh − the block (whose top padding is that 48px
  // gap's twin) − 48px (− the nav bar under it, mobile). Measuring the
  // block's size (not its position) keeps it right as fonts load and the
  // nav bar settles.
  const infoRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const block = infoRef.current?.firstElementChild;
    if (!block) return;
    const root = document.documentElement;
    const measure = () =>
      root.style.setProperty(
        "--stage-info-h",
        `${block.getBoundingClientRect().height}px`,
      );
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(block);
    return () => ro.disconnect();
  }, [shown, items.length]);
  // Clear it when the stage goes.
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty("--stage-info-h");
    },
    [],
  );
  return (
    <div
      className={`transition-opacity duration-1000 ${hidden ? "opacity-0" : "opacity-100"}`}
    >
      {/* Desktop: the cursor says "Scroll". */}
      <ScrollCursor />
      <StageScrollSpace count={items.length} />
      {/* The stage: just the current work (the one before disappears). */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {items.slice(shown - 1, shown).map((item) => (
          // The work at the top left.
          <div
            key={item.id}
            className="absolute top-12 left-12 flex items-start gap-x-6"
          >
            <div
              role="link"
              tabIndex={0}
              aria-label={item.title}
              onClick={() => router.push(item.href)}
              onKeyDown={(e) => {
                if (e.key === "Enter") router.push(item.href);
              }}
              className="pointer-events-auto cursor-pointer"
            >
              {item.images[0] && (
                <ViewTransition name={vtName(item.href)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${item.images[0]}?h=1600&auto=format`}
                    alt={item.title}
                    draggable={false}
                    className="block w-auto h-auto max-h-[calc(100dvh-var(--stage-info-h,12rem)-3rem-var(--nav-h,0px))] lg:max-h-[calc(100dvh-var(--stage-info-h,12rem)-3rem)] max-w-[calc(100vw-6rem)] object-contain"
                  />
                </ViewTransition>
              )}
            </div>
          </div>
        ))}
      </div>
      {/* Fixed at the bottom left (desktop: p-12 from the corner; mobile:
          left-6, above the nav bar): the current work's title, (gap-6) its materials and
          "dimensions, year", then (gap-6) the counter — "3": which work. */}
      {items[shown - 1] && (
        <div ref={infoRef} className="contents">
          <InfoBlock
            title={items[shown - 1].title}
            lines={items[shown - 1].metaLines ?? []}
            // Mobile: above the nav bar (its measured height), still p-12.
            className="max-lg:bottom-[var(--nav-h,3.5rem)]!"
          >
            {/* Twice the gap above it (gap-6 + mt-6). */}
            <p className="mt-6">{shown}</p>
          </InfoBlock>
        </div>
      )}
      {/* The total, "/ 52", fixed at the bottom right, 48px in (mobile:
          above the nav bar), light. */}
      {total > 0 && (
        <p className="fixed right-12 bottom-[calc(var(--nav-h,6rem)+3rem)] lg:bottom-12 z-10 font-gensco text-[18px] leading-tight text-neutral-300 pointer-events-none">
          / {total}
        </p>
      )}
      {/* The next work's image, loaded ahead (hidden), so it's there the
          moment it's swapped in. */}
      {items[shown]?.images[0] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          aria-hidden
          alt=""
          src={`${items[shown].images[0]}?h=1600&auto=format`}
          className="hidden"
        />
      )}
    </div>
  );
}

// The index's grid (Grid — the default when opening Index): every work's /
// exhibition's preview image, small (32px tall), in rows on the page
// background — fixed at the top left (desktop: at most half the screen
// wide; p-12, gap-12; mobile p-6, gap-6). It scrolls like the stage: the
// current one (the stage's, as it opens) full, the rest opacity-50.
// Clicking one closes the index and shows it on the stage.
function PreviewGrid({
  items,
  startAt,
  onChange,
  onPick,
}: {
  items: FeedItem[];
  startAt: number;
  onChange: (i: number) => void;
  onPick: (i: number) => void;
}) {
  const { shown } = useStageScroll(items.length, startAt, onChange);
  return (
    <>
      <StageScrollSpace count={items.length} />
      <div className="fixed top-0 left-0 z-10 w-full lg:max-w-1/2 p-12 lg:p-12 flex flex-wrap gap-12 lg:gap-12 content-start items-end">
        {items.map((item, i) =>
          item.images[0] ? (
            <button
              key={item.id}
              type="button"
              aria-label={`Show ${item.title}`}
              aria-current={i === shown - 1 ? "true" : undefined}
              onClick={() => onPick(i)}
              className={`cursor-pointer transition-opacity hover:opacity-100 ${i === shown - 1 ? "opacity-100" : "opacity-50"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${item.images[0]}?h=120&auto=format`}
                alt={item.title}
                loading="lazy"
                draggable={false}
                className="block h-8 w-auto max-w-12 object-contain"
              />
            </button>
          ) : (
            <span key={item.id} />
          ),
        )}
      </div>
    </>
  );
}

export default function IndexPageClient() {
  const {
    mode,
    sort,
    search,
    worksLayout,
    yearFilter,
    sizeFilter,
    shuffleSeed,
  } = useIndex();
  const { siteReveal } = useUI();
  const { setWorksLayout } = useIndex();
  // The current work / exhibition (0-based), shared by the stage and the
  // index grid — each opens on it and keeps it up to date.
  const [current, setCurrent] = useState(0);
  // Reset on switching pages (works ↔ exhibitions).
  useEffect(() => setCurrent(0), [mode]);
  const openOnStage = (i: number) => {
    setCurrent(i);
    setWorksLayout("image");
  };

  const { filteredWorks } = useWorks();
  const { filteredExhibitions } = useExhibitions();

  function applySort<T>(
    arr: T[],
    byDate: (t: T) => string,
    byTitle: (t: T) => string,
    byYear: (t: T) => number,
  ): T[] {
    const copy = [...arr];
    // Random: a stable shuffle (each item's place from a hash of it and the
    // seed), so the order only changes on Randomize.
    if (sort === "random") {
      const rank = (t: T) => {
        let h = shuffleSeed;
        for (const c of byTitle(t) + byDate(t))
          h = Math.imul(h ^ c.charCodeAt(0), 2654435761);
        return h >>> 0;
      };
      return copy.sort((a, b) => rank(a) - rank(b));
    }
    if (sort === "title")
      return copy.sort((a, b) => byTitle(a).localeCompare(byTitle(b)));
    if (sort === "year") return copy.sort((a, b) => byYear(b) - byYear(a));
    return copy.sort((a, b) => byDate(b).localeCompare(byDate(a)));
  }

  const byDate = applySort(
    filteredWorks,
    (w) => w.date,
    (w) => w.title.rendered,
    (w) => w.acf.year ?? 0,
  );
  // The default order (latest): as dragged in the Studio's Works list
  // (orderRank); any not ranked yet after, newest first.
  const dateRank = new Map(byDate.map((w, i) => [w.id, i]));
  const sortedWorks =
    sort === "latest"
      ? [...byDate].sort((a, b) => {
          if (a.orderRank && b.orderRank)
            return a.orderRank < b.orderRank
              ? -1
              : a.orderRank > b.orderRank
                ? 1
                : 0;
          if (a.orderRank) return -1;
          if (b.orderRank) return 1;
          return dateRank.get(a.id)! - dateRank.get(b.id)!;
        })
      : byDate;

  const sortedExhibitions = applySort(
    filteredExhibitions,
    (e) => e.date,
    (e) => e.title.rendered,
    (e) => parseInt(e.acf.year) || 0,
  );

  const q = search.toLowerCase();
  function applyFilters<T>(arr: T[], getTitle: (t: T) => string): T[] {
    return arr.filter((t) => !q || getTitle(t).toLowerCase().includes(q));
  }

  const visibleWorks = applyFilters(
    sortedWorks.filter(
      (w) =>
        (yearFilter === "all" || String(w.acf.year) === yearFilter) &&
        (sizeFilter === "all" || workSize(w.acf.dimensions) === sizeFilter),
    ),
    (w) => w.title.rendered,
  );
  const visibleExhibitions = applyFilters(
    sortedExhibitions.filter(
      (e) => yearFilter === "all" || String(e.acf.year) === yearFilter,
    ),
    (e) => e.title.rendered,
  );
  return (
    <>
      {/* /index: plain background. Works and exhibitions: the purple image
          as a fixed backdrop (purple-100 shows while it loads), with the
          works grid as a rounded bg-background panel on it. `isolate` keeps
          the -z-10 backdrop above this div's background. */}
      <div
        // Every view starts at the top (List at its own pt-6; Image with the
        // first image centered in the screen).
        // On the page background.
        className="relative isolate min-h-dvh lg:grid lg:grid-cols-12 lg:gap-2 lg:items-start bg-background"
      >
        {/* Page is a 4-col grid (lines up with the nav's 4 columns). Filter
            sidebar: col 1. Works: all 4 columns (one work per column);
            "all": cols 2–3; exhibitions: cols 2–4. */}
        <div className="lg:col-start-1 lg:col-span-12 lg:row-start-1 flex flex-col lg:px-0">
          <div>
            {/* Works as a list (List): every work's title, a link to its
                page, one under another, centered. */}
            {mode === "works" && worksLayout === "list" && (
              <ul className={TITLE_LIST}>
                {visibleWorks.map((w) => (
                  <li key={w.id}>
                    <Link
                      href={`/${w.slug}`}
                      prefetch={false}
                      className={TITLE_LINK}
                    >
                      {w.title.rendered}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {/* Works in the index as a grid (Grid, the default): every
                work's preview image, full screen. */}
            {mode === "works" && worksLayout === "grid" && (
              <PreviewGrid
                items={visibleWorks.map(workFeedItem)}
                startAt={current}
                onChange={setCurrent}
                onPick={openOnStage}
              />
            )}
            {/* Works as a stage (Image): each screen of scrolling places
                the next work on top of the ones before, at the top left. */}
            {mode === "works" && worksLayout === "image" && (
              <WorksStage
                // All of them (the thumbnail grid shows every work; the
                // stage itself only renders the current one).
                items={visibleWorks.map(workFeedItem)}
                total={visibleWorks.length}
                hidden={siteReveal === "covered"}
                startAt={current}
                onChange={setCurrent}
              />
            )}
            {/* Exhibitions in the index as a grid (Grid, the default). */}
            {mode === "exhibitions" && worksLayout === "grid" && (
              <PreviewGrid
                items={visibleExhibitions.map(exhibitionFeedItem)}
                startAt={current}
                onChange={setCurrent}
                onPick={openOnStage}
              />
            )}
            {/* Exhibitions in the index as a list (List): every
                exhibition's title, a link to its page. */}
            {mode === "exhibitions" && worksLayout === "list" && (
              <ul className={TITLE_LIST}>
                {visibleExhibitions.map((ex) => (
                  <li key={ex.id}>
                    <Link
                      href={`/exhibitions/${ex.slug}`}
                      prefetch={false}
                      className={TITLE_LINK}
                    >
                      {ex.title.rendered}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {/* Exhibitions as a stage, as the works: each screen of
                scrolling swaps in the next exhibition's cover image at the
                top left; its title, details and counter at the bottom
                left. */}
            {mode === "exhibitions" && worksLayout === "image" && (
              <WorksStage
                items={visibleExhibitions.map(exhibitionFeedItem)}
                total={visibleExhibitions.length}
                hidden={siteReveal === "covered"}
                startAt={current}
                onChange={setCurrent}
              />
            )}

            {/* Index List view: the page background fading out at the top
                and bottom edges (mobile: just above the nav bar), so the
                titles fade as they scroll off. */}
            {(mode === "works" || mode === "exhibitions") &&
              worksLayout === "list" && (
                <>
                  {/* Top: the page background for the first 48px (the
                      list's pt-12), then the fade below it, from 48px. */}
                  <div
                    aria-hidden
                    className="fixed inset-x-0 top-0 h-12 z-[79] bg-background pointer-events-none"
                  />
                  <div
                    aria-hidden
                    className="fixed inset-x-0 top-12 h-12 z-[79] bg-linear-to-b from-background to-transparent pointer-events-none"
                  />
                  {/* Bottom: the fade just above the nav bar (mobile); on
                      desktop, as at the top: the page background for the
                      last 48px (the list's pb-12), the fade above it. */}
                  <div
                    aria-hidden
                    className="hidden lg:block fixed inset-x-0 bottom-0 h-12 z-[79] bg-background pointer-events-none"
                  />
                  <div
                    aria-hidden
                    className="fixed inset-x-0 bottom-[var(--nav-h,6rem)] lg:bottom-12 h-12 z-[79] bg-linear-to-t from-background to-transparent pointer-events-none"
                  />
                </>
              )}
          </div>
        </div>
      </div>

      {(mode === "works" || mode === "exhibitions") && (
        <>
          <LenisScroll />
          {/* Column labels for the list, fixed across the top. */}
          <IndexNav mode={mode} />
        </>
      )}
    </>
  );
}
