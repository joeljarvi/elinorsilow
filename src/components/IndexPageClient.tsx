"use client";

import { useState, useEffect, useRef, ViewTransition } from "react";
import { vtName } from "@/lib/viewTransition";
import { useWorks } from "@/context/WorksContext";
import { useExhibitions } from "@/context/ExhibitionsContext";
import { useIndex } from "@/context/IndexContext";
import { Work, Exhibition } from "../../lib/sanity";
import LenisScroll from "@/components/LenisScroll";
import IndexNav from "@/components/IndexNav";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { workSize } from "@/lib/workSize";
import { useUI } from "@/context/UIContext";
import InfoBlock from "@/components/InfoBlock";

const BATCH = 24;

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

// The works grid (desktop, 32 columns): where each of the 6 works in a row
// starts — each 2 columns wide with 4 empty columns between (cols 1–2, 7–8,
// 13–14, 19–20, 25–26, 31–32).
// Mobile (4 columns): 2 works per row, each 1 column wide with 1 empty
// column between (cols 1 and 3).
const GRID_START_MOBILE = ["col-start-1", "col-start-3"];
const GRID_START = [
  "lg:col-start-1",
  "lg:col-start-7",
  "lg:col-start-13",
  "lg:col-start-19",
  "lg:col-start-25",
  "lg:col-start-31",
];

// The List view's titles (works and exhibitions alike): stacked, centered,
// Gensco 36px, normal case (as the mobile menu); each a link (TITLE_LINK).
const TITLE_LIST =
  "flex min-h-dvh flex-col items-center lg:items-start justify-start gap-y-0 p-3 pt-6 lg:p-12 font-gensco text-[24px] leading-[1.3] lg:text-[28px] lg:leading-tight normal-case text-center lg:text-left text-neutral-800 ";
const TITLE_LINK = "hover:text-neutral-400 transition-colors";

// How far to scroll (a fraction of the screen's height) to swap in the next
// work on the stage.
const STAGE_STEP = 0.6;

// Works (and exhibitions) as a stage: the works don't scroll. The page is
// empty scroll space, STAGE_STEP of a screen per work; scrolling that far
// swaps in the next work, at the same spot — fixed at the top left. Its
// title and details are fixed at the bottom left. Clicking a work opens its
// page (it zooms in).
function WorksStage({
  items,
  total,
  hidden,
}: {
  items: FeedItem[];
  // How many works there are in all (items may be only the first ones).
  total: number;
  hidden: boolean;
}) {
  const router = useRouter();
  // How many works are on the stage (1 + one per screen scrolled).
  const [shown, setShown] = useState(1);
  // Where the fixed info block's text starts (px from the top of the
  // screen), as --stage-info-top: the work stays at least 48px (gap-12)
  // above it.
  const infoRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The block (inside the wrapper), and its first line (the title).
    const block = infoRef.current?.firstElementChild;
    const el = block?.firstElementChild;
    if (!block || !el) return;
    const root = document.documentElement;
    const measure = () =>
      root.style.setProperty(
        "--stage-info-top",
        `${el.getBoundingClientRect().top}px`,
      );
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(block);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      root.style.removeProperty("--stage-info-top");
    };
  }, [shown, items.length]);
  useEffect(() => {
    let frame = 0;
    const update = () =>
      setShown(
        Math.max(
          1,
          Math.min(
            items.length,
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
  }, [items.length]);
  return (
    <div
      className={`transition-opacity duration-1000 ${hidden ? "opacity-0" : "opacity-100"}`}
    >
      {/* The scroll space: STAGE_STEP of a screen per work (plus a screen,
          so the last one can be reached). */}
      <div
        aria-hidden
        style={{ height: `${(items.length - 1) * STAGE_STEP * 100 + 100}dvh` }}
      />
      {/* The stage: just the current work (the one before disappears). */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {items.slice(shown - 1, shown).map((item) => (
          <div
            key={item.id}
            role="link"
            tabIndex={0}
            aria-label={item.title}
            onClick={() => router.push(item.href)}
            onKeyDown={(e) => {
              if (e.key === "Enter") router.push(item.href);
            }}
            className="absolute top-12 left-12 flex flex-col items-start pointer-events-auto cursor-pointer"
          >
            {item.images[0] && (
              <ViewTransition name={vtName(item.href)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${item.images[0]}?h=1600&auto=format`}
                  alt={item.title}
                  draggable={false}
                  className="block w-auto h-auto max-h-[min(62.5vh,calc(var(--stage-info-top,100dvh)-3rem-3rem))] max-w-[calc(100vw-6rem)] object-contain"
                />
              </ViewTransition>
            )}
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
        <p className="fixed right-12 bottom-[calc(var(--nav-h,3.5rem)+3rem)] lg:bottom-12 z-10 font-gensco text-[18px] leading-tight text-neutral-300 pointer-events-none">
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

export default function IndexPageClient() {
  const router = useRouter();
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
  const [visibleCount, setVisibleCount] = useState(BATCH);
  const sentinelRef = useRef<HTMLDivElement>(null);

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
  useEffect(() => {
    setVisibleCount(BATCH);
  }, [mode, sort, visibleWorks.length, visibleExhibitions.length]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisibleCount((c) => c + BATCH);
      },
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
            {/* Works as a grid (Grid): desktop 6 per row with 4 empty
                columns between, mobile 2 per row (4 columns, 1 empty
                between) — every work the same width.
                Clicking one opens its page. */}
            {mode === "works" && worksLayout === "grid" && (
              <div
                // Desktop: 32 columns, 6 works per row, each 2 columns wide
                // with 4 empty columns between (see GRID_START) — all the
                // same width, the first and last at the edges.
                className="relative grid grid-cols-4 lg:grid-cols-32 gap-x-0 gap-y-36 lg:gap-y-36 px-3 pt-3 pb-24 lg:px-12 lg:pt-30 items-start"
              >
                {/* About the archive — absolute at the top left (scrolls
                    away with the page); in the title block's type. */}

                {visibleWorks.slice(0, visibleCount).map((w, i) => (
                  // Not a real link (no address shown on hover): clicking
                  // (or Enter) opens the work's page.
                  <div
                    key={w.id}
                    role="link"
                    tabIndex={0}
                    onClick={() => router.push(`/${w.slug}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") router.push(`/${w.slug}`);
                    }}
                    aria-label={w.title.rendered}
                    className={`col-span-1 lg:col-span-2 ${GRID_START_MOBILE[i % 2]} ${GRID_START[i % 6]} flex flex-col items-center justify-start cursor-pointer`}
                  >
                    {w.image_url && (
                      // Zooms into (and back out of) the work's page.
                      <ViewTransition name={vtName(`/${w.slug}`)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`${w.image_url}?w=1000&auto=format`}
                          alt={w.title.rendered}
                          loading="lazy"
                          className="block w-full h-auto"
                        />
                      </ViewTransition>
                    )}
                  </div>
                ))}
              </div>
            )}
            {/* Works as a stage (Image): each screen of scrolling places
                the next work on top of the ones before, at the top left. */}
            {mode === "works" && worksLayout === "image" && (
              <WorksStage
                items={visibleWorks.slice(0, visibleCount).map(workFeedItem)}
                total={visibleWorks.length}
                hidden={siteReveal === "covered"}
              />
            )}
            {/* Exhibitions in the index (List; also if Grid is still set
                from works — no exhibitions grid): every exhibition's title,
                a link to its page — as the works list. */}
            {mode === "exhibitions" && worksLayout !== "image" && (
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
                items={visibleExhibitions
                  .slice(0, visibleCount)
                  .map(exhibitionFeedItem)}
                total={visibleExhibitions.length}
                hidden={siteReveal === "covered"}
              />
            )}

            <div ref={sentinelRef} className="h-1" />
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
