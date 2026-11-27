"use client";

import { useState, useEffect, useRef, ViewTransition } from "react";
import { vtName } from "@/lib/viewTransition";
import {
  useFirstLoad,
  REVEAL_IMAGES,
  REVEAL_FILTER,
  REVEAL_WAIT,
  REVEAL_TITLE,
  TITLE_MS,
  TYPED_EVENT,
  useTyped,
} from "@/lib/firstLoad";
import { useWorks } from "@/context/WorksContext";
import { useExhibitions } from "@/context/ExhibitionsContext";
import { useIndex } from "@/context/IndexContext";
import { Work, Exhibition } from "../../lib/sanity";
import LenisScroll from "@/components/LenisScroll";
import IndexNav from "@/components/IndexNav";
import TitleBlock from "@/components/TitleBlock";
import ActiveFilters from "@/components/ActiveFilters";
import { useCssHeightVar } from "@/lib/useCssHeightVar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { workSize } from "@/lib/workSize";
import { useUI, type ImageSize } from "@/context/UIContext";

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
    href: `/exhibitions/${ex.slug}`,
    // The first three only, the cover included (the rest are on its page).
    images: exhibitionImageUrls(ex).slice(0, 3),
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
  "flex min-h-dvh flex-col items-center lg:items-start justify-start gap-y-0 p-3 font-gensco text-[24px] leading-[1.3] lg:text-[28px] lg:leading-tight normal-case text-center lg:text-left text-neutral-800 ";
const TITLE_LINK = "hover:text-purple-300 transition-all";

// Works / exhibitions as a feed: one item under another, at least a screen
// tall, its images centered in a column (a work has one, an exhibition all
// of its own); clicking one opens its page. The title and metadata of the
// item in view (the one crossing the middle of the screen) are fixed at the
// bottom left and change as the page scrolls.
function Feed({
  items,
  hidden,
  size,
  maxW = "max-w-1/2 lg:max-w-1/6",
  sameWidth = false,
  align = "center",
  gap = "",
  top = "",
  titleBelow = false,
  titleAbove = false,
  titleOnlyMobile = false,
  fullWidth = false,
  horizontal = false,
  onNearEnd,
  peek = false,
  titleClassName = "",
  totalItems,
}: {
  items: FeedItem[];
  // How many items match the filters (items may be only the first page).
  totalItems: number;
  hidden: boolean;
  // The images' width limit (a static Tailwind class).
  maxW?: string;
  // Every image the same width (maxW wide, at most the screen height less
  // 4rem).
  sameWidth?: boolean;
  // Where each item's images sit: centered (works) or at the left
  // (exhibitions).
  align?: "center" | "left";
  // The space between one item and the next (a static Tailwind class).
  gap?: string;
  // The space above the first item (a static Tailwind class).
  top?: string;
  // Mobile: each item's title in the flow, just below its images (works),
  // instead of fixed at the top left (exhibitions).
  titleBelow?: boolean;
  // Each item's title in the flow, attached to the top of its first image
  // (exhibitions) — instead of fixed at the top.
  titleAbove?: boolean;
  // Mobile: the fixed title shows the title only, no metadata (works).
  titleOnlyMobile?: boolean;
  // Every image the full width of the page, the fixed title over them on
  // no background (exhibitions).
  fullWidth?: boolean;
  // Desktop: every image in one row (the same height), scrolled sideways —
  // the mouse wheel scrolls it too.
  horizontal?: boolean;
  // Sideways: called when the item in view is near the end of `items` (to
  // load more — the page's "load more" point is out of reach then).
  onNearEnd?: () => void;
  // Sideways: the space before each item set so that, with the item before
  // it at the left edge (px-6), exactly half of it shows at the right edge.
  peek?: boolean;
  // Extra classes for the fixed title block (a static Tailwind class).
  titleClassName?: string;
  // The image size setting: the images' height limit.
  size: ImageSize;
}) {
  const [active, setActive] = useState(0);
  // The load reveal, on the site's first load only: images, then the
  // title, then the filters (with the nav bar).
  const firstLoad = useFirstLoad();
  // …the images and filter wait for the title to finish typing.
  const typed = useTyped(firstLoad);
  const reveal = (cls: string) =>
    firstLoad ? (typed ? cls : REVEAL_WAIT) : "";
  // The title fades in as soon as there's one to show; once it has, the
  // rest follows (TYPED_EVENT).
  const titleShown = Boolean(items[active]);
  useEffect(() => {
    if (!firstLoad || !titleShown) return;
    const t = setTimeout(
      () => window.dispatchEvent(new Event(TYPED_EVENT)),
      TITLE_MS,
    );
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titleShown]);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const router = useRouter();
  // The title block's height, as --title-h (exhibition images fit between
  // it and the nav bar).
  const titleRef = useRef<HTMLDivElement>(null);
  useCssHeightVar(titleRef, "--title-h", Boolean(items[active]));
  // The sideways row (horizontal, desktop).
  const rowRef = useRef<HTMLDivElement>(null);
  const [sideways, setSideways] = useState(false);
  useEffect(() => {
    if (!horizontal) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setSideways(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [horizontal]);
  // Sideways: the mouse wheel (up / down) scrolls the row left / right.
  useEffect(() => {
    const row = rowRef.current;
    if (!sideways || !row) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      row.scrollLeft += e.deltaY + e.deltaX;
    };
    row.addEventListener("wheel", onWheel, { passive: false });
    return () => row.removeEventListener("wheel", onWheel);
  }, [sideways]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting)
            setActive(Number((entry.target as HTMLElement).dataset.index));
      },
      // A line across the middle of the screen — down the middle of the
      // row when it scrolls sideways.
      sideways
        ? { root: rowRef.current, rootMargin: "0px -50% 0px -50%" }
        : { rootMargin: "-50% 0px -50% 0px" },
    );
    refs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [items, sideways]);
  useEffect(() => {
    if (sideways && onNearEnd && active >= items.length - 3) onNearEnd();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sideways, active, items.length]);
  // Peek: each item's width (measured — they're all the same height, but
  // as wide as their images), and the row's width.
  const [widths, setWidths] = useState<number[]>([]);
  // …and the width of the text beside each (title, materials, …).
  const sideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [sideWidths, setSideWidths] = useState<number[]>([]);
  const [rowWidth, setRowWidth] = useState(0);
  useEffect(() => {
    const row = rowRef.current;
    if (!sideways || !peek || !row) return;
    const measure = () => {
      setRowWidth(row.clientWidth);
      setWidths(refs.current.map((el) => el?.offsetWidth ?? 0));
      setSideWidths(sideRefs.current.map((el) => el?.offsetWidth ?? 0));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    refs.current.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [sideways, peek, items]);
  // The space before item i (i > 0): the row (no padding), less the item
  // before and half of this one — at least room for the text to the right
  // of the item before (its width + 12px) and 24px more.
  // The first work: 24px in from the left edge (pl-6) — so the second's
  // space is 24px less, to still show half of it on the first screen.
  const FIRST_INSET = 24;
  const peekGap = (i: number) => {
    if (!sideways || !peek) return undefined;
    if (i === 0) return FIRST_INSET;
    if (!widths[i - 1] || !widths[i]) return undefined;
    return Math.max(
      (sideWidths[i - 1] ?? 0) + 36,
      rowWidth - widths[i - 1] - widths[i] / 2 - (i === 1 ? FIRST_INSET : 0),
    );
  };
  const current = items[active];
  const imageClass = fullWidth
    ? // Mobile: the full width (inside the item's px-3), any height.
      // Desktop: at most maxW wide and as tall as the screen less the
      // title bar and the nav bar (their measured heights), keeping
      // proportions (horizontal: all 70% of the screen tall).
      `block w-full h-auto lg:w-auto ${maxW} lg:max-h-[calc(100dvh-var(--title-h,0px)-var(--nav-h,0px))] ${horizontal ? "lg:h-[70dvh] lg:max-w-none lg:max-h-none" : ""}`
    : sameWidth
      ? // Capped at two-thirds of the screen height (a tall work keeps its
        // proportions inside the same-width box).
        `block w-auto h-auto max-h-[62.5vh] ${maxW} object-contain object-left object-top ${align === "left" ? "" : "lg:object-center"} ${horizontal ? "lg:h-[70dvh] lg:w-auto lg:max-w-none lg:max-h-none" : ""}`
      : // Exhibitions: each image at most the screen's height less the
        // title block (top) and the nav bar (bottom) — their measured heights.
        `block w-auto h-auto ${maxW} max-h-[calc(100dvh-var(--title-h,0px)-var(--nav-h,0px))] object-contain ${align === "left" ? "object-left" : ""}`;
  return (
    <>
      {/* Fixed across the top (Image mode): the current item's title and
          metadata at the left, the active filters at the right — one row,
          on the same baseline (items-baseline). Shown even with no items,
          so the filters can still be changed. */}
      <div
        ref={titleRef}
        // No background (the filter floats over the page); text-neutral-800.
        className={`fixed top-0 left-0  z-70 w-full bg-transparent text-neutral-800 pointer-events-none flex items-baseline justify-between gap-x-6 pb-3 px-3 pt-3 lg:px-3 lg:pt-3 lg:pb-3  transition-opacity duration-500 ${hidden ? "opacity-0" : "opacity-100"}`}
      >
        {current ? (
          <TitleBlock
            title={current.title}
            metadata={current.metadata}
            titleOnlyMobile={titleOnlyMobile}
            textWidth="max-w-full pr-1 lg:max-w-xl"
            // At the top left of the fixed row (not with titleBelow;
            // peek: mobile only.)
            className={`pr-24 ${titleBelow || titleAbove ? "hidden" : ""} ${peek ? "lg:hidden" : ""} ${titleClassName} ${firstLoad ? REVEAL_TITLE : ""}`}
          />
        ) : (
          <span />
        )}
        {/* The filters, at the top right, 12px from the top (pt-3) —
            "Filter" for All, then "Filter : Paintings" etc. (mobile and
            desktop). */}
        <ActiveFilters
          allAsFilter
          // Desktop only (mobile: in the nav bar, after Index).
          className={`hidden lg:flex absolute top-3 right-3 lg:right-6 shrink-0 pointer-events-auto font-gensco text-[18px] leading-tight text-neutral-800 ${reveal(REVEAL_FILTER)}`}
        />
      </div>
      <div
        ref={rowRef}
        // Horizontal (desktop): one row filling the screen, scrolled
        // sideways (Lenis leaves it alone).
        data-lenis-prevent={horizontal || undefined}
        className={`flex flex-col ${gap} ${top} ${horizontal ? `lg:fixed lg:inset-0 lg:flex-row ${peek ? "lg:items-start lg:px-0" : "lg:items-center lg:px-6"} lg:overflow-x-auto lg:overflow-y-hidden` : ""} transition-opacity duration-1000 ${hidden ? "opacity-0" : "opacity-100"} ${reveal(REVEAL_IMAGES)}`}
      >
        {items.map((item, i) => (
          // Not a real link (no address shown in the browser's corner on
          // hover): clicking (or Enter) opens the item's page.
          <div
            key={item.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-index={i}
            style={{ marginLeft: peekGap(i) }}
            role="link"
            tabIndex={0}
            onClick={() => router.push(item.href)}
            onKeyDown={(e) => {
              if (e.key === "Enter") router.push(item.href);
            }}
            aria-label={item.title}
            // Mobile, titleBelow: from the top left (pt-3), the title just
            // below the images; otherwise centered
            // in the screen (desktop: or at the left, align="left").
            // fullWidth: the images stacked, px-6 at the sides, gap-y-6
            // between (gap-y-3 on desktop) — no minimum height.
            className={`flex flex-col items-start ${align === "left" ? "" : "lg:items-center"} ${fullWidth ? `px-3 ${horizontal ? "gap-y-6 lg:flex-row lg:items-center lg:shrink-0 lg:px-0 lg:gap-x-[50vw]" : "gap-y-3"}` : `min-h-dvh px-3 ${titleBelow ? "" : "lg:gap-y-6"} ${horizontal ? "lg:min-h-0 lg:shrink-0 lg:px-0" : titleBelow ? "" : "lg:px-6"} ${peek ? "lg:relative lg:items-start lg:justify-start lg:pt-6" : ""} ${titleBelow ? "justify-start gap-y-3 lg:pt-[var(--title-h,0px)]" : sameWidth ? "justify-start gap-y-3 pt-[var(--title-h,0px)]" : "justify-center gap-y-3"} ${item.images.length > 1 ? (titleBelow ? "lg:py-6" : "py-6") : ""}`} cursor-pointer`}
          >
            {/* titleBelow: one row at the left of the page (mobile and
                desktop) — the title block (mobile: the title only), then
                the work, its bottom on the baseline of the title block's
                last line (items-baseline-last). */}
            <div
              className={
                titleBelow
                  ? `flex flex-col items-start gap-y-3 lg:flex-row lg:flex-nowrap lg:items-baseline-last lg:gap-x-3 w-full max-w-full self-start font-gensco text-[18px] leading-tight text-left text-neutral-800`
                  : "contents"
              }
            >
              {/* titleBelow: "Title, metadata" then the IMAGE — desktop in
                  one row on one baseline (the image's bottom); mobile the
                  title just below the image, attached to its bottom. */}
              {titleBelow && (
                // One run of text: "Title, metadata" (the image right after
                // it; mobile: below, when it doesn't fit).
                <span className="order-2 lg:order-1 min-w-0 lg:max-w-1/2">
                  <span className="lg:uppercase">{item.title}</span>
                  {/* Mobile: the title only; desktop: ", metadata" too. */}
                  {item.metadata && (
                    <span className="hidden lg:inline">, {item.metadata}</span>
                  )}
                </span>
              )}
              <div
                className={
                  titleBelow ? "order-1 lg:order-3 w-fit max-w-full min-w-0" : "contents"
                }
              >
                {/* titleAbove: the title and metadata just above the first
                    image, at the left of the page (12px in). */}
                {titleAbove && (
                  <TitleBlock
                    title={item.title}
                    metadata={item.metadata}
                    // Mobile: the title only, in normal case (as on works).
                    titleOnlyMobile
                    className={`self-start -mb-2 pl-12 pr-3 lg:px-0 max-lg:[&>:first-child]:normal-case ${titleClassName}`}
                  />
                )}
                {item.images.map((src, j) => {
                  // eslint-disable-next-line @next/next/no-img-element
                  const img = (
                    <img
                      key={src}
                      src={`${src}?h=1600&auto=format`}
                      alt={j === 0 ? item.title : ""}
                      loading={i < 2 && j === 0 ? "eager" : "lazy"}
                      draggable={false}
                      className={
                        titleBelow
                          ? imageClass.replace(maxW, "max-w-full")
                          : imageClass
                      }
                    />
                  );
                  // The first image zooms into (and back out of) the page.
                  const first = (
                    <ViewTransition key={src} name={vtName(item.href)}>
                      {img}
                    </ViewTransition>
                  );
                  return j === 0 ? first : img;
                })}
                {/* Peek (desktop): to the right of the image, level with its
                top — "TITLE, materials, dimensions, year" on one line;
                out of the flow, so the item is as wide as the image only. */}
                {peek && (
                  <div
                    ref={(el) => {
                      sideRefs.current[i] = el;
                    }}
                    className="hidden lg:flex flex-col absolute left-full top-6 ml-3 w-max max-w-none whitespace-nowrap font-gensco text-[24px] leading-tight text-left text-neutral-800"
                  >
                    {/* "TITLE, materials, dimensions, year" — one line. */}
                    <p>
                      <span className="uppercase">{item.title}</span>
                      {(item.metaLines ?? [item.metadata]).map((line) => (
                        <span key={line}>, {line}</span>
                      ))}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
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
  // Image size (S / M / L): a site-wide setting, kept in UIContext. Each
  // view starts at L.
  const { imageSize, setImageSize, siteReveal } = useUI();
  useEffect(() => {
    setImageSize("L");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);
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
                className="relative grid grid-cols-4 lg:grid-cols-32 gap-x-0 gap-y-36 lg:gap-y-36 px-3 pt-3 pb-24 items-start"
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
            {/* Works as a feed (Image). */}
            {mode === "works" && worksLayout === "image" && (
              <Feed
                items={visibleWorks.slice(0, visibleCount).map(workFeedItem)}
                totalItems={visibleWorks.length}
                // Works: mobile at most two-thirds of the screen wide;
                // desktop 62.5vh tall, any width (up to the page).
                maxW="max-w-2/3 lg:max-w-full"
                sameWidth
                // Each work's title just below it (mobile: the title only —
                // the rest is on the work's page).
                titleBelow
                titleOnlyMobile
                // 12px above the first work (desktop: 96px).
                top="mt-3 lg:mt-24"
                // The title block at most 2/3 of the screen on mobile (clear of
                // the filters, top right), max-w-5xl on desktop (! beats its
                // max-w-6xl).
                titleClassName="max-w-full lg:max-w-5xl!"
                hidden={siteReveal === "covered"}
                size={imageSize}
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
            {/* Exhibitions as a feed. */}
            {mode === "exhibitions" && worksLayout === "image" && (
              <Feed
                items={visibleExhibitions
                  .slice(0, visibleCount)
                  .map(exhibitionFeedItem)}
                totalItems={visibleExhibitions.length}
                maxW="max-w-full lg:max-w-3/4"
                // Mobile: every image the full page width (less px-3);
                // desktop: at most 3/4 wide and fitting the screen. Between
                // exhibitions: half a screen (gap-y-[50vh]).
                fullWidth
                gap="gap-y-[50vh]"
                // Each exhibition's title attached to the top of its first
                // image (not fixed).
                titleAbove
                // 96px of space above the first exhibition.
                top="mt-24"
                // The title block at most 2/3 of the screen on mobile (clear of
                // the filters, top right), max-w-5xl on desktop (! beats its
                // max-w-6xl).
                titleClassName="max-w-full lg:max-w-5xl!"
                hidden={siteReveal === "covered"}
                size={imageSize}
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
